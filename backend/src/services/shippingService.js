const { ALGERIAN_WILAYAS } = require('../constants/algerianWilayas');

const DEFAULT_SHIPPING_CONFIG = Object.freeze({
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

const normalizeWilaya = (value) => String(value || '').trim().toLowerCase();

const normalizeZone = (zone = {}, config = DEFAULT_SHIPPING_CONFIG) => ({
  id: zone.id || null,
  wilaya: String(zone.wilaya || '').trim(),
  fee: toSafeNumber(zone.fee, config.standardShippingFee),
  freeShippingThreshold:
    zone.freeShippingThreshold == null ? null : toSafeNumber(zone.freeShippingThreshold, null),
  isActive: zone.isActive !== false,
});

const normalizeShippingConfig = (settings = {}, zones = []) => {
  const normalized = {
    freeShippingThreshold: toSafeNumber(
      settings.freeShippingThreshold,
      DEFAULT_SHIPPING_CONFIG.freeShippingThreshold
    ),
    standardShippingFee: toSafeNumber(
      settings.standardShippingFee,
      DEFAULT_SHIPPING_CONFIG.standardShippingFee
    ),
    expressShippingFee: toSafeNumber(
      settings.expressShippingFee,
      DEFAULT_SHIPPING_CONFIG.expressShippingFee
    ),
    collectionPointFee: toSafeNumber(
      settings.collectionPointFee,
      DEFAULT_SHIPPING_CONFIG.collectionPointFee
    ),
    estimatedDeliveryDays: Math.max(
      1,
      toSafeNumber(settings.estimatedDeliveryDays, DEFAULT_SHIPPING_CONFIG.estimatedDeliveryDays)
    ),
  };

  return {
    ...normalized,
    zones: (zones || [])
      .map((zone) => normalizeZone(zone, normalized))
      .sort((left, right) => left.wilaya.localeCompare(right.wilaya)),
  };
};

const ensureSettings = async (prisma) =>
  prisma.settings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      freeShippingThreshold: DEFAULT_SHIPPING_CONFIG.freeShippingThreshold,
      standardShippingFee: DEFAULT_SHIPPING_CONFIG.standardShippingFee,
      expressShippingFee: DEFAULT_SHIPPING_CONFIG.expressShippingFee,
      collectionPointFee: DEFAULT_SHIPPING_CONFIG.collectionPointFee,
      estimatedDeliveryDays: DEFAULT_SHIPPING_CONFIG.estimatedDeliveryDays,
    },
  });

const ensureDeliveryZones = async (prisma, config) => {
  const existingZones = await prisma.deliveryZone.findMany({
    select: {
      wilaya: true,
    },
  });

  const knownWilayas = new Set(existingZones.map((zone) => normalizeWilaya(zone.wilaya)));
  const missingWilayas = ALGERIAN_WILAYAS.filter((wilaya) => !knownWilayas.has(normalizeWilaya(wilaya)));

  if (missingWilayas.length) {
    await prisma.deliveryZone.createMany({
      data: missingWilayas.map((wilaya) => ({
        wilaya,
        fee: config.standardShippingFee,
        freeShippingThreshold: null,
        isActive: true,
      })),
      skipDuplicates: true,
    });
  }
};

const getShippingConfig = async (prisma) => {
  const settings = await ensureSettings(prisma);
  const config = normalizeShippingConfig(settings);

  await ensureDeliveryZones(prisma, config);

  const zones = await prisma.deliveryZone.findMany({
    orderBy: { wilaya: 'asc' },
  });

  return normalizeShippingConfig(settings, zones);
};

const getBaseShippingFee = (config = DEFAULT_SHIPPING_CONFIG) =>
  normalizeShippingConfig(config).standardShippingFee;

const getEstimatedDeliveryDays = (config = DEFAULT_SHIPPING_CONFIG) =>
  normalizeShippingConfig(config).estimatedDeliveryDays;

const getDeliveryZoneForWilaya = (wilaya, config = DEFAULT_SHIPPING_CONFIG) => {
  if (!wilaya) {
    return null;
  }

  const normalizedConfig = normalizeShippingConfig(config, config.zones);
  return (
    normalizedConfig.zones.find(
      (zone) => zone.isActive && normalizeWilaya(zone.wilaya) === normalizeWilaya(wilaya)
    ) || null
  );
};

const getFreeShippingThresholdForWilaya = (wilaya, config = DEFAULT_SHIPPING_CONFIG) => {
  const normalizedConfig = normalizeShippingConfig(config, config.zones);
  const zone = getDeliveryZoneForWilaya(wilaya, normalizedConfig);
  return zone?.freeShippingThreshold ?? normalizedConfig.freeShippingThreshold;
};

const getShippingFeeForWilaya = (wilaya, config = DEFAULT_SHIPPING_CONFIG) => {
  const normalizedConfig = normalizeShippingConfig(config, config.zones);
  const zone = getDeliveryZoneForWilaya(wilaya, normalizedConfig);
  return zone?.fee ?? normalizedConfig.standardShippingFee;
};

const isFreeShipping = (subtotal, config = DEFAULT_SHIPPING_CONFIG, wilaya = null) => {
  const threshold = getFreeShippingThresholdForWilaya(wilaya, config);
  return toSafeNumber(subtotal, 0) >= threshold;
};

const calculateShipping = (
  subtotal,
  deliveryMethodOrOptions = 'standard',
  config = DEFAULT_SHIPPING_CONFIG
) => {
  const normalizedConfig = normalizeShippingConfig(config, config.zones);
  const options =
    deliveryMethodOrOptions && typeof deliveryMethodOrOptions === 'object'
      ? deliveryMethodOrOptions
      : { deliveryMethod: deliveryMethodOrOptions };
  const deliveryMethod = options.deliveryMethod || 'standard';
  const wilaya = options.wilaya || null;

  if (deliveryMethod === 'express') {
    return normalizedConfig.expressShippingFee;
  }

  if (deliveryMethod === 'collection') {
    return normalizedConfig.collectionPointFee;
  }

  return isFreeShipping(subtotal, normalizedConfig, wilaya)
    ? 0
    : getShippingFeeForWilaya(wilaya, normalizedConfig);
};

const calculateExpectedDeliveryDate = (config = DEFAULT_SHIPPING_CONFIG, fromDate = new Date()) => {
  const days = getEstimatedDeliveryDays(config);
  return new Date(new Date(fromDate).getTime() + days * 24 * 60 * 60 * 1000);
};

module.exports = {
  DEFAULT_SHIPPING_CONFIG,
  normalizeShippingConfig,
  getShippingConfig,
  getBaseShippingFee,
  getEstimatedDeliveryDays,
  getDeliveryZoneForWilaya,
  getShippingFeeForWilaya,
  getFreeShippingThresholdForWilaya,
  isFreeShipping,
  calculateShipping,
  calculateExpectedDeliveryDate,
};
