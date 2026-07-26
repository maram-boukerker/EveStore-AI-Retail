const { trackShipment } = require('../services/externalDeliveryService');

const deliveryWebhook = async (req, res) => {
  try {
    const provider = String(req.params?.provider || '').trim() || 'unknown';
    const payload = req.body || {};
    const trackingNumber = String(payload.trackingNumber || payload.tracking_number || '').trim() || null;
    const trackedShipment = await trackShipment(trackingNumber, provider);

    console.log('[deliveryWebhook] received', {
      provider,
      trackingNumber,
      payload,
    });

    res.json({
      received: true,
      provider,
      trackingNumber,
      shipment: trackedShipment,
      note: 'Delivery webhook placeholder received. Ready for provider integration.',
    });
  } catch (error) {
    console.error('Delivery webhook error:', error);
    res.status(500).json({ error: 'Failed to process delivery webhook' });
  }
};

module.exports = {
  deliveryWebhook,
};
