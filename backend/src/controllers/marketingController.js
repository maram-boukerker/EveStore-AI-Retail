const { PrismaClient } = require('@prisma/client');
const { getRequestIp, logAudit, resolveAuditActor } = require('../utils/auditLogger');
const {
  getPersonalizedPromotionForUser,
  normalizeSegmentConditions,
} = require('../services/segmentService');

const prisma = new PrismaClient();

const escapeCsvValue = (value) => {
  const normalized = value == null ? '' : String(value);
  return `"${normalized.replace(/"/g, '""')}"`;
};

const buildMarketingProductSelect = () => ({
  id: true,
  name: true,
  slug: true,
  price: true,
  images: true,
  status: true,
  stock: true,
  isActive: true,
  isFeatured: true,
  featuredOrder: true,
  updatedAt: true,
  category: {
    select: {
      id: true,
      name: true,
    },
  },
});

const sortFeaturedProducts = (products = []) =>
  [...products].sort((left, right) => {
    const leftOrder = left.featuredOrder == null ? Number.MAX_SAFE_INTEGER : left.featuredOrder;
    const rightOrder = right.featuredOrder == null ? Number.MAX_SAFE_INTEGER : right.featuredOrder;

    if (leftOrder !== rightOrder) {
      return leftOrder - rightOrder;
    }

    return new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
  });

const serializeSegment = (segment) => ({
  ...segment,
  conditions: normalizeSegmentConditions(segment.conditions),
  promotions: Array.isArray(segment.promotions)
    ? segment.promotions.map((link) => link.promotion)
    : [],
  promotionIds: Array.isArray(segment.promotions)
    ? segment.promotions.map((link) => link.promotionId)
    : [],
});

const getFeaturedProducts = async (req, res) => {
  try {
    const search = String(req.query?.search || '').trim();
    const where = {
      isActive: true,
      status: {
        in: ['draft', 'published'],
      },
    };

    if (search) {
      where.OR = [
        { name: { path: ['en'], string_contains: search } },
        { name: { path: ['ar'], string_contains: search } },
        { name: { path: ['fr'], string_contains: search } },
        { slug: { contains: search, mode: 'insensitive' } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }],
      take: 250,
      select: buildMarketingProductSelect(),
    });

    const featured = sortFeaturedProducts(products.filter((product) => product.isFeatured));

    res.json({
      featured,
      products,
    });
  } catch (error) {
    console.error('Get marketing featured products error:', error);
    res.status(500).json({ error: 'Failed to load featured products' });
  }
};

const updateFeaturedProducts = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const productIds = Array.isArray(req.body?.productIds)
      ? [...new Set(req.body.productIds.map((id) => String(id || '').trim()).filter(Boolean))]
      : [];

    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        isActive: true,
        status: {
          in: ['draft', 'published'],
        },
      },
      select: {
        id: true,
      },
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({ error: 'One or more selected products are unavailable.' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.product.updateMany({
        where: {
          OR: [{ isFeatured: true }, { featuredOrder: { not: null } }],
        },
        data: {
          isFeatured: false,
          featuredOrder: null,
        },
      });

      for (let index = 0; index < productIds.length; index += 1) {
        await tx.product.update({
          where: { id: productIds[index] },
          data: {
            isFeatured: true,
            featuredOrder: index + 1,
          },
        });
      }
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'UPDATE_HOMEPAGE_FEATURED_PRODUCTS',
      entityType: 'product',
      entityId: productIds[0] || null,
      details: {
        featuredProductIds: productIds,
      },
      ipAddress: getRequestIp(req),
    });

    const refreshedProducts = await prisma.product.findMany({
      where: {
        isFeatured: true,
      },
      select: buildMarketingProductSelect(),
    });

    res.json({
      featured: sortFeaturedProducts(refreshedProducts),
    });
  } catch (error) {
    console.error('Update marketing featured products error:', error);
    res.status(500).json({ error: 'Failed to update featured products' });
  }
};

const getSegments = async (req, res) => {
  try {
    const segments = await prisma.userSegment.findMany({
      include: {
        promotions: {
          include: {
            promotion: true,
          },
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
      orderBy: [{ updatedAt: 'desc' }],
    });

    res.json(segments.map(serializeSegment));
  } catch (error) {
    console.error('Get marketing segments error:', error);
    res.status(500).json({ error: 'Failed to load user segments' });
  }
};

const createSegment = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const name = String(req.body?.name || '').trim();
    const description = String(req.body?.description || '').trim() || null;
    const isActive = req.body?.isActive !== false;
    const conditions = normalizeSegmentConditions(req.body?.conditions);
    const promotionIds = Array.isArray(req.body?.promotionIds)
      ? [...new Set(req.body.promotionIds.map((id) => String(id || '').trim()).filter(Boolean))]
      : [];

    if (!name) {
      return res.status(400).json({ error: 'Segment name is required.' });
    }

    const existing = await prisma.userSegment.findUnique({
      where: { name },
    });

    if (existing) {
      return res.status(400).json({ error: 'Segment name already exists.' });
    }

    if (promotionIds.length) {
      const promotionCount = await prisma.promotion.count({
        where: {
          id: {
            in: promotionIds,
          },
        },
      });

      if (promotionCount !== promotionIds.length) {
        return res.status(400).json({ error: 'One or more selected promotions are invalid.' });
      }
    }

    const segment = await prisma.userSegment.create({
      data: {
        name,
        description,
        isActive,
        conditions,
        promotions: promotionIds.length
          ? {
              create: promotionIds.map((promotionId) => ({
                promotionId,
              })),
            }
          : undefined,
      },
      include: {
        promotions: {
          include: {
            promotion: true,
          },
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'CREATE_USER_SEGMENT',
      entityType: 'user_segment',
      entityId: segment.id,
      details: {
        name,
        promotionIds,
        conditions,
      },
      ipAddress: getRequestIp(req),
    });

    res.status(201).json(serializeSegment(segment));
  } catch (error) {
    console.error('Create marketing segment error:', error);
    res.status(500).json({ error: 'Failed to create user segment' });
  }
};

const updateSegment = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const { id } = req.params;
    const existing = await prisma.userSegment.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Segment not found.' });
    }

    const name = req.body?.name !== undefined ? String(req.body.name || '').trim() : existing.name;
    const description =
      req.body?.description !== undefined
        ? String(req.body.description || '').trim() || null
        : existing.description;
    const isActive = req.body?.isActive !== undefined ? req.body.isActive !== false : existing.isActive;
    const conditions =
      req.body?.conditions !== undefined
        ? normalizeSegmentConditions(req.body.conditions)
        : normalizeSegmentConditions(existing.conditions);
    const promotionIds =
      req.body?.promotionIds !== undefined
        ? [...new Set((Array.isArray(req.body.promotionIds) ? req.body.promotionIds : []).map((promotionId) => String(promotionId || '').trim()).filter(Boolean))]
        : null;

    if (!name) {
      return res.status(400).json({ error: 'Segment name is required.' });
    }

    const duplicate = await prisma.userSegment.findFirst({
      where: {
        name,
        id: {
          not: id,
        },
      },
      select: {
        id: true,
      },
    });

    if (duplicate) {
      return res.status(400).json({ error: 'Segment name already exists.' });
    }

    if (promotionIds && promotionIds.length) {
      const promotionCount = await prisma.promotion.count({
        where: {
          id: {
            in: promotionIds,
          },
        },
      });

      if (promotionCount !== promotionIds.length) {
        return res.status(400).json({ error: 'One or more selected promotions are invalid.' });
      }
    }

    const segment = await prisma.$transaction(async (tx) => {
      await tx.userSegment.update({
        where: { id },
        data: {
          name,
          description,
          isActive,
          conditions,
        },
      });

      if (promotionIds) {
        await tx.segmentPromotion.deleteMany({
          where: { segmentId: id },
        });

        if (promotionIds.length) {
          await tx.segmentPromotion.createMany({
            data: promotionIds.map((promotionId) => ({
              segmentId: id,
              promotionId,
            })),
            skipDuplicates: true,
          });
        }
      }

      return tx.userSegment.findUnique({
        where: { id },
        include: {
          promotions: {
            include: {
              promotion: true,
            },
            orderBy: {
              createdAt: 'asc',
            },
          },
        },
      });
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'UPDATE_USER_SEGMENT',
      entityType: 'user_segment',
      entityId: id,
      details: {
        name,
        promotionIds,
        conditions,
        isActive,
      },
      ipAddress: getRequestIp(req),
    });

    res.json(serializeSegment(segment));
  } catch (error) {
    console.error('Update marketing segment error:', error);
    res.status(500).json({ error: 'Failed to update user segment' });
  }
};

const deleteSegment = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const { id } = req.params;
    const existing = await prisma.userSegment.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
      },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Segment not found.' });
    }

    await prisma.userSegment.delete({
      where: { id },
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'DELETE_USER_SEGMENT',
      entityType: 'user_segment',
      entityId: id,
      details: {
        name: existing.name,
      },
      ipAddress: getRequestIp(req),
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Delete marketing segment error:', error);
    res.status(500).json({ error: 'Failed to delete user segment' });
  }
};

const getPersonalizedPromotion = async (req, res) => {
  try {
    const userId = req.user?.userId || req.user?.id;

    if (!userId) {
      console.error('[PERSONALIZED] No userId in req.user:', req.user);
      return res.status(401).json({ error: 'Authentication required.' });
    }

    console.log('[PERSONALIZED] Fetching promo for userId:', userId);
    const personalized = await getPersonalizedPromotionForUser(prisma, userId);
    console.log('[PERSONALIZED] Result - segments:', personalized.segments.length, 'promotion:', personalized.promotion?.code);

    res.json({
      snapshot: personalized.snapshot,
      segments: personalized.segments.map((segment) => ({
        id: segment.id,
        name: segment.name,
        description: segment.description,
      })),
      promotion: personalized.promotion
        ? {
            id: personalized.promotion.id,
            code: personalized.promotion.code,
            type: personalized.promotion.type,
            value: personalized.promotion.value,
            minOrderAmount: personalized.promotion.minOrderAmount,
            maxUses: personalized.promotion.maxUses,
            usedCount: personalized.promotion.usedCount,
            segmentName: personalized.promotion.segmentName,
          }
        : null,
    });
  } catch (error) {
    console.error('Get personalized marketing promotion error:', error);
    res.status(500).json({ error: 'Failed to resolve personalized promotion' });
  }
};

const exportPromotions = async (req, res) => {
  try {
    const promotions = await prisma.promotion.findMany({
      include: {
        segmentLinks: {
          include: {
            segment: {
              select: {
                name: true,
              },
            },
          },
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    const header = [
      'code',
      'type',
      'value',
      'minOrderAmount',
      'maxUses',
      'usedCount',
      'isActive',
      'startsAt',
      'expiresAt',
      'segments',
      'createdAt',
    ];

    const rows = promotions.map((promotion) =>
      [
        promotion.code,
        promotion.type,
        promotion.value,
        promotion.minOrderAmount,
        promotion.maxUses,
        promotion.usedCount,
        promotion.isActive ? 'true' : 'false',
        promotion.startsAt ? promotion.startsAt.toISOString() : '',
        promotion.expiresAt ? promotion.expiresAt.toISOString() : '',
        (promotion.segmentLinks || []).map((link) => link.segment?.name).filter(Boolean).join(' | '),
        promotion.createdAt.toISOString(),
      ]
        .map(escapeCsvValue)
        .join(',')
    );

    const csv = [header.map(escapeCsvValue).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="marketing_promotions_${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csv);
  } catch (error) {
    console.error('Export promotions error:', error);
    res.status(500).json({ error: 'Failed to export promotions' });
  }
};

module.exports = {
  getFeaturedProducts,
  updateFeaturedProducts,
  getSegments,
  createSegment,
  updateSegment,
  deleteSegment,
  getPersonalizedPromotion,
  exportPromotions,
};
