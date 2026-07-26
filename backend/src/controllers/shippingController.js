const { PrismaClient } = require('@prisma/client');
const {
  getShippingConfig,
  getBaseShippingFee,
  getShippingFeeForWilaya,
} = require('../services/shippingService');

const prisma = new PrismaClient();

const getConfig = async (req, res) => {
  try {
    const config = await getShippingConfig(prisma);
    const wilaya = String(req.query?.wilaya || '').trim() || null;

    res.json({
      ...config,
      baseShippingFee: getBaseShippingFee(config),
      selectedWilaya: wilaya,
      selectedWilayaFee: wilaya ? getShippingFeeForWilaya(wilaya, config) : null,
    });
  } catch (error) {
    console.error('Get shipping config error:', error);
    res.status(500).json({ error: 'Failed to get shipping config' });
  }
};

module.exports = {
  getConfig,
};
