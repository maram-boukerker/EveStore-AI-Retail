export const DEFAULT_SHIPPING_CONFIG = Object.freeze({
  freeShippingThreshold: 20000,
  standardShippingFee: 900,
  expressShippingFee: 1500,
  collectionPointFee: 400,
  estimatedDeliveryDays: 3,
  zones: [],
});

const toSafeNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizeWilaya = (value) => String(value || "").trim().toLowerCase();

const normalizeZone = (zone = {}, config = DEFAULT_SHIPPING_CONFIG) => ({
  id: zone.id || null,
  wilaya: String(zone.wilaya || "").trim(),
  fee: toSafeNumber(zone.fee, config.standardShippingFee),
  freeShippingThreshold:
    zone.freeShippingThreshold == null ? null : toSafeNumber(zone.freeShippingThreshold, null),
  isActive: zone.isActive !== false,
});

export const normalizeShippingConfig = (config = {}) => {
  const normalized = {
    freeShippingThreshold: toSafeNumber(
      config.freeShippingThreshold,
      DEFAULT_SHIPPING_CONFIG.freeShippingThreshold
    ),
    standardShippingFee: toSafeNumber(
      config.standardShippingFee,
      DEFAULT_SHIPPING_CONFIG.standardShippingFee
    ),
    expressShippingFee: toSafeNumber(
      config.expressShippingFee,
      DEFAULT_SHIPPING_CONFIG.expressShippingFee
    ),
    collectionPointFee: toSafeNumber(
      config.collectionPointFee,
      DEFAULT_SHIPPING_CONFIG.collectionPointFee
    ),
    estimatedDeliveryDays: Math.max(
      1,
      toSafeNumber(config.estimatedDeliveryDays, DEFAULT_SHIPPING_CONFIG.estimatedDeliveryDays)
    ),
  };

  return {
    ...normalized,
    zones: (config.zones || []).map((zone) => normalizeZone(zone, normalized)),
  };
};

export const getShippingZoneForWilaya = (wilaya, config = DEFAULT_SHIPPING_CONFIG) => {
  const normalized = normalizeShippingConfig(config);
  return (
    normalized.zones.find(
      (zone) => zone.isActive && normalizeWilaya(zone.wilaya) === normalizeWilaya(wilaya)
    ) || null
  );
};

export const getShippingThresholdForWilaya = (wilaya, config = DEFAULT_SHIPPING_CONFIG) => {
  const normalized = normalizeShippingConfig(config);
  const zone = getShippingZoneForWilaya(wilaya, normalized);
  return zone?.freeShippingThreshold ?? normalized.freeShippingThreshold;
};

export const getShippingFeeForWilaya = (wilaya, config = DEFAULT_SHIPPING_CONFIG) => {
  const normalized = normalizeShippingConfig(config);
  const zone = getShippingZoneForWilaya(wilaya, normalized);
  return zone?.fee ?? normalized.standardShippingFee;
};

export const calculateShippingFee = (
  subtotal,
  deliveryMethod = "standard",
  config = DEFAULT_SHIPPING_CONFIG,
  wilaya = null
) => {
  const normalized = normalizeShippingConfig(config);

  if (deliveryMethod === "express") {
    return normalized.expressShippingFee;
  }

  if (deliveryMethod === "collection") {
    return normalized.collectionPointFee;
  }

  return subtotal >= getShippingThresholdForWilaya(wilaya, normalized)
    ? 0
    : getShippingFeeForWilaya(wilaya, normalized);
};

export const getFreeShippingRemaining = (
  subtotal,
  config = DEFAULT_SHIPPING_CONFIG,
  wilaya = null
) => {
  const threshold = getShippingThresholdForWilaya(wilaya, config);
  return Math.max(0, threshold - (Number(subtotal) || 0));
};
