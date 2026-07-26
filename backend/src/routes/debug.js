const express = require('express');
const router = express.Router();
const { requireAdmin } = require('../middleware/auth');
const { getMatchingSegmentsForUser } = require('../services/segmentService');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

router.use(requireAdmin);

router.get('/segment/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    console.log('[DEBUG] Evaluating segments for userId:', userId);
    
    const [snapshot, segments, user] = await Promise.all([
      require('../services/segmentService').getMatchingSegmentsForUser(prisma, userId),
      prisma.userSegment.findMany({
        where: { isActive: true },
        include: {
          promotions: {
            include: {
              promotion: true,
            },
          },
        },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, firstName: true, lastName: true },
      }),
    ]);
    
    const segmentResults = segments.map(segment => {
      const conditions = segment.conditions || {};
      const normalizedConditions = {
        categoryIds: Array.isArray(conditions.categoryIds) ? conditions.categoryIds : [],
        minSpend: Number(conditions.minSpend) || 0,
        minOrders: Number(conditions.minOrders) || 0,
      };
      
      const matches = require('../services/segmentService').matchesSegmentConditions(snapshot, segment.conditions);
      
      return {
        id: segment.id,
        name: segment.name,
        description: segment.description,
        conditions: normalizedConditions,
        matches,
        promotions: segment.promotions
          .filter(link => link.promotion && link.promotion.isActive)
          .map(link => ({
            id: link.promotion.id,
            code: link.promotion.code,
            type: link.promotion.type,
            value: link.promotion.value,
            isActive: link.promotion.isActive,
          })),
      };
    });
    
    const matchingSegments = segmentResults.filter(s => s.matches);
    const eligiblePromotions = matchingSegments.flatMap(s => s.promotions);
    
    res.json({
      user: user || null,
      snapshot: {
        totalSpend: snapshot.snapshot.totalSpend,
        orderCount: snapshot.snapshot.orderCount,
        purchasedCategoryIds: snapshot.snapshot.purchasedCategoryIds,
      },
      totalSegments: segments.length,
      segments: segmentResults,
      matchingSegments: matchingSegments.length,
      eligiblePromotions: eligiblePromotions,
      bestPromotion: eligiblePromotions.length > 0 ? eligiblePromotions[0] : null,
    });
  } catch (error) {
    console.error('[DEBUG] Segment evaluation error:', error);
    res.status(500).json({ error: 'Failed to evaluate segments', details: error.message });
  }
});

module.exports = router;