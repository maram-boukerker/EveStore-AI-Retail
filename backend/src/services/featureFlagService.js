const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const DEFAULT_FEATURE_FLAGS = Object.freeze({
  chatbot: true,
  ar: true,
});

const FEATURE_FLAG_KEYS = Object.freeze(Object.keys(DEFAULT_FEATURE_FLAGS));

const ensureFeatureFlags = async () => {
  await Promise.all(
    FEATURE_FLAG_KEYS.map((key) =>
      prisma.featureFlag.upsert({
        where: { key },
        update: {},
        create: {
          key,
          enabled: DEFAULT_FEATURE_FLAGS[key],
        },
      })
    )
  );
};

const mapFlags = (records) =>
  FEATURE_FLAG_KEYS.reduce(
    (accumulator, key) => {
      const record = records.find((item) => item.key === key);
      accumulator[key] = record ? Boolean(record.enabled) : DEFAULT_FEATURE_FLAGS[key];
      return accumulator;
    },
    {}
  );

const getFeatureFlags = async () => {
  await ensureFeatureFlags();
  const flags = await prisma.featureFlag.findMany({
    where: { key: { in: FEATURE_FLAG_KEYS } },
    orderBy: { key: 'asc' },
  });

  return mapFlags(flags);
};

const getFeatureFlag = async (key) => {
  if (!FEATURE_FLAG_KEYS.includes(key)) {
    return null;
  }

  await ensureFeatureFlags();
  return prisma.featureFlag.findUnique({
    where: { key },
  });
};

const setFeatureFlag = async (key, enabled) => {
  if (!FEATURE_FLAG_KEYS.includes(key)) {
    return null;
  }

  const normalizedEnabled = Boolean(enabled);
  const updatedFlag = await prisma.featureFlag.upsert({
    where: { key },
    update: { enabled: normalizedEnabled },
    create: {
      key,
      enabled: normalizedEnabled,
    },
  });

  if (key === 'chatbot') {
    await prisma.settings.upsert({
      where: { id: 'default' },
      update: { chatbotEnabled: normalizedEnabled },
      create: {
        id: 'default',
        chatbotEnabled: normalizedEnabled,
      },
    });
  }

  return updatedFlag;
};

const isFeatureEnabled = async (key) => {
  const flag = await getFeatureFlag(key);
  return flag ? Boolean(flag.enabled) : false;
};

module.exports = {
  DEFAULT_FEATURE_FLAGS,
  FEATURE_FLAG_KEYS,
  ensureFeatureFlags,
  getFeatureFlags,
  getFeatureFlag,
  setFeatureFlag,
  isFeatureEnabled,
};
