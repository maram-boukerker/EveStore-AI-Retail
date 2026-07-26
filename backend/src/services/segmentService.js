const { isSupportedPromotionType } = require('./promotionService');

const VALID_ORDER_STATUSES = new Set(['confirmed', 'shipped', 'delivered']);
const VALID_PAYMENT_STATUSES = new Set(['paid', 'validated']);

const normalizeStringList = (value) =>
  Array.isArray(value)
    ? [...new Set(value.map((entry) => String(entry || '').trim()).filter(Boolean))]
    : [];

const normalizeInteger = (value, fallback = 0) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizeSegmentConditions = (conditions = {}) => {
  const source = conditions && typeof conditions === 'object' ? conditions : {};
  return {
    categoryIds: normalizeStringList(source.categoryIds),
    minSpend: Math.max(0, normalizeInteger(source.minSpend, 0)),
    minOrders: Math.max(0, normalizeInteger(source.minOrders, 0)),
  };
};

const isPromotionCurrentlyEligible = (promotion) => {
  if (!promotion || !promotion.isActive || !isSupportedPromotionType(promotion.type)) {
    return false;
  }

  if (promotion.maxUses && promotion.usedCount >= promotion.maxUses) {
    return false;
  }

  const now = new Date();
  if (promotion.startsAt && new Date(promotion.startsAt) > now) {
    return false;
  }

  if (promotion.expiresAt && new Date(promotion.expiresAt) < now) {
    return false;
  }

  return true;
};

const buildUserBehaviorSnapshot = async (prisma, userId) => {
  console.log('[SEGMENT] buildUserBehaviorSnapshot for userId:', userId);
  const orders = await prisma.order.findMany({
    where: {
      userId,
      status: {
        not: 'cancelled',
      },
    },
    include: {
      items: {
        include: {
          product: {
            select: {
              categoryId: true,
            },
          },
        },
      },
    },
  });

  console.log('[SEGMENT] Found', orders.length, 'non-cancelled orders');

  const qualifyingOrders = orders.filter((order) => {
    if (order.paymentStatus === 'refunded') {
      console.log('[SEGMENT] Order', order.id, 'EXCLUDED - refunded');
      return false;
    }

    if (order.paymentMethod === 'cod') {
      const isValid = VALID_ORDER_STATUSES.has(order.status);
      console.log('[SEGMENT] Order', order.id, 'COD status:', order.status, 'qualifies:', isValid);
      return isValid;
    }

    const isValid = VALID_PAYMENT_STATUSES.has(String(order.paymentStatus || '').toLowerCase());
    console.log('[SEGMENT] Order', order.id, 'paymentStatus:', order.paymentStatus, 'qualifies:', isValid);
    return isValid;
  });

  console.log('[SEGMENT] Qualifying orders:', qualifyingOrders.length);

  const purchasedCategoryIds = [
    ...new Set(
      qualifyingOrders.flatMap((order) =>
        (order.items || []).map((item) => item.product?.categoryId).filter(Boolean)
      )
    ),
  ];

  const totalSpend = qualifyingOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);

  console.log('[SEGMENT] Snapshot - totalSpend:', totalSpend, 'orderCount:', qualifyingOrders.length, 'categories:', purchasedCategoryIds);

  return {
    totalSpend,
    orderCount: qualifyingOrders.length,
    purchasedCategoryIds,
  };
};

const matchesSegmentConditions = (snapshot, rawConditions) => {
  const conditions = normalizeSegmentConditions(rawConditions);
  console.log('[SEGMENT] Checking conditions:', conditions, 'against snapshot:', snapshot);

  if (conditions.minSpend > snapshot.totalSpend) {
    console.log('[SEGMENT] FAILS - minSpend:', conditions.minSpend, '> user spend:', snapshot.totalSpend);
    return false;
  }

  if (conditions.minOrders > snapshot.orderCount) {
    console.log('[SEGMENT] FAILS - minOrders:', conditions.minOrders, '> user orders:', snapshot.orderCount);
    return false;
  }

  if (
    conditions.categoryIds.length &&
    !conditions.categoryIds.some((categoryId) => snapshot.purchasedCategoryIds.includes(categoryId))
  ) {
    console.log('[SEGMENT] FAILS - categoryIds required:', conditions.categoryIds, 'user has:', snapshot.purchasedCategoryIds);
    return false;
  }

  console.log('[SEGMENT] PASSES - user matches segment conditions');
  return true;
};

const getMatchingSegmentsForUser = async (prisma, userId) => {
  console.log('[SEGMENT] Getting segments for userId:', userId, 'type:', typeof userId);
  const [snapshot, segments] = await Promise.all([
    buildUserBehaviorSnapshot(prisma, userId),
    prisma.userSegment.findMany({
      where: { isActive: true },
      include: {
        promotions: {
          include: {
            promotion: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  console.log('[SEGMENT] User snapshot:', snapshot);
  console.log('[SEGMENT] Active segments:', segments.length);

  const matchingSegments = segments.filter((segment) =>
    matchesSegmentConditions(snapshot, segment.conditions)
  );

  console.log('[SEGMENT] Matching segments:', matchingSegments.map(s => s.name));

  return {
    snapshot,
    segments: matchingSegments,
  };
};

const getPersonalizedPromotionForUser = async (prisma, userId) => {
  const { snapshot, segments } = await getMatchingSegmentsForUser(prisma, userId);
  const promotions = [];
  const seenPromotionIds = new Set();

  segments.forEach((segment) => {
    (segment.promotions || []).forEach((link) => {
      const promotion = link.promotion;
      if (!promotion || seenPromotionIds.has(promotion.id) || !isPromotionCurrentlyEligible(promotion)) {
        return;
      }

      seenPromotionIds.add(promotion.id);
      promotions.push({
        ...promotion,
        segmentId: segment.id,
        segmentName: segment.name,
      });
    });
  });

  promotions.sort((left, right) => {
    if (right.value !== left.value) {
      return right.value - left.value;
    }
    return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
  });

  return {
    snapshot,
    segments,
    promotion: promotions[0] || null,
    promotions,
  };
};

module.exports = {
  normalizeSegmentConditions,
  matchesSegmentConditions,
  getMatchingSegmentsForUser,
  getPersonalizedPromotionForUser,
};
