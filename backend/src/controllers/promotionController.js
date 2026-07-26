const { PrismaClient } = require('@prisma/client');
const {
  calculatePromotionDiscount,
  isSupportedPromotionType,
  resolvePromotionFields,
  validatePromotionCode,
  usePromotionCode,
} = require('../services/promotionService');
const notificationService = require('../services/notificationService');
const NT = require('../constants/notificationTypes');

const prisma = new PrismaClient();

const generateLabelId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let labelId = 'PC-';
  for (let i = 0; i < 8; i++) {
    labelId += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return labelId;
};

const getPromotions = async (req, res) => {
  try {
    const { page = 1, limit = 50, isActive } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (isActive === 'true') where.isActive = true;

    const [promotions, total] = await Promise.all([
      prisma.promotion.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' }
      }),
      prisma.promotion.count({ where })
    ]);

    res.json({
      data: promotions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get promotions error:', error);
    res.status(500).json({ error: 'Failed to get promotions' });
  }
};

const getPromotionById = async (req, res) => {
  try {
    const { id } = req.params;
    const promotion = await prisma.promotion.findUnique({ where: { id } });
    
    if (!promotion) {
      return res.status(404).json({ error: 'Promotion not found' });
    }
    
    res.json(promotion);
  } catch (error) {
    console.error('Get promotion error:', error);
    res.status(500).json({ error: 'Failed to get promotion' });
  }
};

const createPromotion = async (req, res) => {
  try {
    const {
      code,
      type,
      value,
      minOrderAmount,
      maxUses,
      startsAt,
      expiresAt,
      isActive,
    } = resolvePromotionFields(req.body);

    if (!code || !type || !value) {
      return res.status(400).json({ error: 'Code, type, and value are required' });
    }

    if (!isSupportedPromotionType(type)) {
      return res.status(400).json({
        error: 'Only percentage or fixed discount promo codes are supported.',
      });
    }

    const existing = await prisma.promotion.findUnique({
      where: { code: code.toUpperCase() }
    });

    if (existing) {
      return res.status(400).json({ error: 'Code already exists' });
    }

    const promotion = await prisma.promotion.create({
      data: {
        code: code.toUpperCase(),
        type,
        value: parseInt(value),
        minOrderAmount: minOrderAmount ? parseInt(minOrderAmount) : null,
        maxUses: maxUses ? parseInt(maxUses) : null,
        startsAt: startsAt ? new Date(startsAt) : null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive: isActive !== undefined ? isActive : true
      }
    });

    const actorId = req.user?.userId;
    if (promotion.isActive) {
      await notificationService.notifyRoleExcluding(
        'marketing_manager',
        actorId,
        NT.PROMOTION_ACTIVATED,
        'Promotion activated',
        `Promo code ${promotion.code} is now active.`,
        { promotionId: promotion.id, code: promotion.code, href: '/marketing/promo-codes' }
      );
    }

    res.status(201).json(promotion);
  } catch (error) {
    console.error('Create promotion error:', error);
    res.status(500).json({ error: 'Failed to create promotion' });
  }
};

const updatePromotion = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      code,
      type,
      value,
      minOrderAmount,
      maxUses,
      startsAt,
      expiresAt,
      isActive,
    } = resolvePromotionFields(req.body);

    const existing = await prisma.promotion.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Promotion not found' });
    }

    if (code && code.toUpperCase() !== existing.code) {
      const codeExists = await prisma.promotion.findUnique({
        where: { code: code.toUpperCase() }
      });
      if (codeExists) {
        return res.status(400).json({ error: 'Code already exists' });
      }
    }

    if (type !== undefined && !isSupportedPromotionType(type)) {
      return res.status(400).json({
        error: 'Only percentage or fixed discount promo codes are supported.',
      });
    }

    const wasActive = existing.isActive;

    const promotion = await prisma.promotion.update({
      where: { id },
      data: {
        code: code ? code.toUpperCase() : undefined,
        type,
        value: value ? parseInt(value) : undefined,
        minOrderAmount: minOrderAmount !== undefined ? (minOrderAmount ? parseInt(minOrderAmount) : null) : undefined,
        maxUses: maxUses !== undefined ? (maxUses ? parseInt(maxUses) : null) : undefined,
        startsAt: startsAt !== undefined ? (startsAt ? new Date(startsAt) : null) : undefined,
        expiresAt: expiresAt !== undefined ? (expiresAt ? new Date(expiresAt) : null) : undefined,
        isActive
      }
    });

    const actorId = req.user?.userId;
    if (!wasActive && promotion.isActive) {
      await notificationService.notifyRoleExcluding(
        'marketing_manager',
        actorId,
        NT.PROMOTION_ACTIVATED,
        'Promotion activated',
        `Promo code ${promotion.code} is now active.`,
        { promotionId: promotion.id, code: promotion.code, href: '/marketing/promo-codes' }
      );
    } else if (wasActive && !promotion.isActive) {
      await notificationService.notifyRoleExcluding(
        'marketing_manager',
        actorId,
        NT.PROMOTION_DEACTIVATED,
        'Promotion deactivated',
        `Promo code ${promotion.code} was deactivated.`,
        { promotionId: promotion.id, code: promotion.code, href: '/marketing/promo-codes' }
      );
    }

    res.json(promotion);
  } catch (error) {
    console.error('Update promotion error:', error);
    res.status(500).json({ error: 'Failed to update promotion' });
  }
};

const deletePromotion = async (req, res) => {
  try {
    const { id } = req.params;
    const existingPromo = await prisma.promotion.findUnique({ where: { id } });
    await prisma.promotion.delete({ where: { id } });
    const actorId = req.user?.userId;
    if (existingPromo?.isActive) {
      await notificationService.notifyRoleExcluding(
        'marketing_manager',
        actorId,
        NT.PROMOTION_DEACTIVATED,
        'Promotion removed',
        `Promo code ${existingPromo.code} was deleted.`,
        { promotionId: id, code: existingPromo.code, href: '/marketing/promo-codes' }
      );
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Delete promotion error:', error);
    res.status(500).json({ error: 'Failed to delete promotion' });
  }
};

const validatePromotion = async (code, orderTotal) =>
  validatePromotionCode(prisma, code, orderTotal);

const usePromotion = async (code) =>
  usePromotionCode(prisma, code);

module.exports = {
  getPromotions,
  getPromotionById,
  createPromotion,
  updatePromotion,
  deletePromotion,
  validatePromotion,
  usePromotion,
  calculatePromotionDiscount,
};
