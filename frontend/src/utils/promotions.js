const normalizePromotionType = (type) =>
  String(type || "")
    .trim()
    .toLowerCase();

export const calculatePromotionDiscount = (subtotal, promotion) => {
  const total = Number(subtotal) || 0;
  const type = normalizePromotionType(promotion?.promotionType || promotion?.type);
  const value = Number(promotion?.promotionValue ?? promotion?.value) || 0;

  if (type === "percentage" || type === "percent") {
    return Math.max(0, Math.round((total * value) / 100));
  }

  if (type === "fixed" || type === "fixed_amount" || type === "amount") {
    return Math.max(0, Math.min(total, value));
  }

  return Number(promotion?.discountAmount) || 0;
};
