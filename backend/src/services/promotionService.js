const normalizePromotionType = (type) =>
  String(type || '')
    .trim()
    .toLowerCase();

const SUPPORTED_PROMOTION_TYPES = ['percentage', 'percent', 'fixed', 'fixed_amount', 'amount'];

const isSupportedPromotionType = (type) =>
  SUPPORTED_PROMOTION_TYPES.includes(normalizePromotionType(type));

const resolvePromotionFields = (payload = {}) => ({
  code: payload.code,
  type: payload.type || payload.discountType,
  value: payload.value ?? payload.discountValue,
  minOrderAmount: payload.minOrderAmount,
  maxUses: payload.maxUses,
  startsAt: payload.startsAt,
  expiresAt: payload.expiresAt,
  isActive: payload.isActive,
});

const calculatePromotionDiscount = (subtotal, promotion) => {
  const total = Number(subtotal) || 0;
  const type = normalizePromotionType(promotion?.type);
  const value = Number(promotion?.value) || 0;

  if (type === 'percentage' || type === 'percent') {
    return Math.max(0, Math.round((total * value) / 100));
  }

  if (type === 'fixed' || type === 'fixed_amount' || type === 'amount') {
    return Math.max(0, Math.min(total, value));
  }

  return 0;
};

const validatePromotionCode = async (prisma, code, orderTotal) => {
  const normalizedCode = String(code || '').trim().toUpperCase();

  if (!normalizedCode) {
    return { valid: false, error: 'Promo code is required' };
  }

  const promotion = await prisma.promotion.findUnique({
    where: { code: normalizedCode },
  });

  if (!promotion) {
    return { valid: false, error: 'Invalid code' };
  }

  if (!promotion.isActive) {
    return { valid: false, error: 'Code is inactive' };
  }

  if (!isSupportedPromotionType(promotion.type)) {
    return {
      valid: false,
      error: 'This promo type is no longer supported. Free shipping is applied automatically.',
    };
  }

  if (promotion.maxUses && promotion.usedCount >= promotion.maxUses) {
    return { valid: false, error: 'Code usage limit reached' };
  }

  if (promotion.startsAt && new Date() < new Date(promotion.startsAt)) {
    return { valid: false, error: 'Code not yet active' };
  }

  if (promotion.expiresAt && new Date() > new Date(promotion.expiresAt)) {
    return { valid: false, error: 'Code has expired' };
  }

  if (promotion.minOrderAmount && orderTotal < promotion.minOrderAmount) {
    return {
      valid: false,
      error: `Minimum order of ${promotion.minOrderAmount} DA required`,
    };
  }

  return { valid: true, promotion };
};

const usePromotionCode = async (prisma, code) => {
  await prisma.promotion.update({
    where: { code: String(code || '').trim().toUpperCase() },
    data: {
      usedCount: {
        increment: 1,
      },
    },
  });
};

module.exports = {
  resolvePromotionFields,
  normalizePromotionType,
  isSupportedPromotionType,
  calculatePromotionDiscount,
  validatePromotionCode,
  usePromotionCode,
};
