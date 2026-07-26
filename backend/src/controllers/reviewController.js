const { PrismaClient } = require('@prisma/client');
const { logAudit, getRequestIp, resolveAuditActor } = require('../utils/auditLogger');

const prisma = new PrismaClient();

const getReviews = async (req, res) => {
  try {
    const { productId, status, search, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (productId) where.productId = productId;
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { comment: { contains: search, mode: 'insensitive' } },
        { user: { firstName: { contains: search, mode: 'insensitive' } } },
        { user: { lastName: { contains: search, mode: 'insensitive' } } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
        { product: { slug: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, firstName: true, lastName: true, avatar: true, email: true }
          },
          product: {
            select: { id: true, name: true, slug: true, images: true }
          },
        }
      }),
      prisma.review.count({ where })
    ]);

    res.json({
      data: reviews,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ error: 'Failed to get reviews' });
  }
};

const getReviewById = async (req, res) => {
  try {
    const { id } = req.params;
    const review = await prisma.review.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, avatar: true, email: true }
        },
        product: {
          select: { id: true, name: true, slug: true, images: true }
        }
      }
    });

    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    res.json(review);
  } catch (error) {
    console.error('Get review error:', error);
    res.status(500).json({ error: 'Failed to get review' });
  }
};

const createReview = async (req, res) => {
  try {
    const { productId, rating, title, comment, images } = req.body;
    const userId = req.user.userId;

    if (!productId || !rating || !comment) {
      return res.status(400).json({ error: 'Product ID, rating, and comment are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId }
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const existingReview = await prisma.review.findFirst({
      where: {
        userId,
        productId,
        status: { not: 'rejected' }
      }
    });

    if (existingReview) {
      return res.status(400).json({ error: 'You have already reviewed this product' });
    }

    const hasPurchased = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: {
          userId,
          status: 'delivered'
        }
      }
    });

    const review = await prisma.review.create({
      data: {
        productId,
        userId,
        rating,
        title,
        comment,
        images: images || [],
        isVerified: !!hasPurchased,
        status: 'approved'
      },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, avatar: true, email: true }
        }
      }
    });

    res.status(201).json(review);
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ error: 'Failed to create review' });
  }
};

const updateReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, title, comment, images, status } = req.body;
    const userId = req.user.userId;
    const userRole = req.user.role;

    const existingReview = await prisma.review.findUnique({
      where: { id }
    });

    if (!existingReview) {
      return res.status(404).json({ error: 'Review not found' });
    }

    if (existingReview.userId !== userId && userRole !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to update this review' });
    }

    const review = await prisma.review.update({
      where: { id },
      data: {
        ...(rating && { rating }),
        ...(title !== undefined && { title }),
        ...(comment && { comment }),
        ...(images && { images }),
        ...(status && userRole === 'admin' && { status })
      },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, avatar: true, email: true }
        }
      }
    });

    res.json(review);
  } catch (error) {
    console.error('Update review error:', error);
    res.status(500).json({ error: 'Failed to update review' });
  }
};

const deleteReview = async (req, res) => {
  try {
    const { id } = req.params;
    const userRole = req.user.role;
    const actor = await resolveAuditActor(req);

    const existingReview = await prisma.review.findUnique({
      where: { id },
      include: {
        user: {
          select: { email: true },
        },
        product: {
          select: { slug: true, name: true },
        },
      },
    });

    if (!existingReview) {
      return res.status(404).json({ error: 'Review not found' });
    }

    if (userRole !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this review' });
    }

    await prisma.review.delete({
      where: { id }
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'DELETE_REVIEW',
      entityType: 'review',
      entityId: id,
      details: {
        targetUserEmail: existingReview.user?.email || null,
        productSlug: existingReview.product?.slug || null,
        productName: existingReview.product?.name?.en || null,
        status: existingReview.status,
      },
      ipAddress: getRequestIp(req),
    });

    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ error: 'Failed to delete review' });
  }
};

const moderateReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const actor = await resolveAuditActor(req);

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const existingReview = await prisma.review.findUnique({
      where: { id },
      include: {
        user: {
          select: { email: true, firstName: true, lastName: true },
        },
        product: {
          select: { id: true, name: true, slug: true, images: true }
        }
      }
    });

    if (!existingReview) {
      return res.status(404).json({ error: 'Review not found' });
    }

    const review = await prisma.review.update({
      where: { id },
      data: { status },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, avatar: true, email: true }
        },
        product: {
          select: { id: true, name: true, slug: true, images: true }
        }
      }
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: status === 'approved' ? 'APPROVE_REVIEW' : 'REJECT_REVIEW',
      entityType: 'review',
      entityId: review.id,
      details: {
        previousStatus: existingReview.status,
        newStatus: status,
        productId: review.product?.id || null,
        productSlug: review.product?.slug || null,
        productName: review.product?.name?.en || null,
        reviewOwner: existingReview.user?.email || null,
      },
      ipAddress: getRequestIp(req),
    });

    res.json(review);
  } catch (error) {
    console.error('Moderate review error:', error);
    res.status(500).json({ error: 'Failed to moderate review' });
  }
};

const markHelpful = async (req, res) => {
  try {
    const { id } = req.params;

    const review = await prisma.review.update({
      where: { id },
      data: { helpful: { increment: 1 } }
    });

    res.json(review);
  } catch (error) {
    console.error('Mark helpful error:', error);
    res.status(500).json({ error: 'Failed to mark review as helpful' });
  }
};

const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [reviews, total, stats] = await Promise.all([
      prisma.review.findMany({
        where: { productId, status: 'approved' },
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, firstName: true, lastName: true, avatar: true, email: true }
          }
        }
      }),
      prisma.review.count({ where: { productId, status: 'approved' } }),
      prisma.review.aggregate({
        where: { productId, status: 'approved' },
        _avg: { rating: true },
        _count: true
      })
    ]);

    const ratingDistribution = await prisma.review.groupBy({
      by: ['rating'],
      where: { productId, status: 'approved' },
      _count: true
    });

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    ratingDistribution.forEach(item => {
      distribution[item.rating] = item._count;
    });

    res.json({
      data: reviews,
      stats: {
        averageRating: stats._avg.rating || 0,
        totalReviews: stats._count,
        distribution
      },
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get product reviews error:', error);
    res.status(500).json({ error: 'Failed to get product reviews' });
  }
};

module.exports = {
  getReviews,
  getReviewById,
  createReview,
  updateReview,
  deleteReview,
  moderateReview,
  markHelpful,
  getProductReviews
};
