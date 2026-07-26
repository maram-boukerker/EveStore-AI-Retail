const buildMockTrackingNumber = (orderId, provider) => {
  const safeProvider = String(provider || 'local').replace(/[^a-z0-9]/gi, '').toUpperCase() || 'LOCAL';
  return `${safeProvider}-${String(orderId || '').replace(/-/g, '').slice(0, 10).toUpperCase()}`;
};

const createShipment = async (orderData = {}) => {
  const provider = String(orderData.provider || orderData.deliveryProvider || 'manual').trim() || 'manual';
  const resolvedTrackingNumber =
    orderData.trackingNumber || buildMockTrackingNumber(orderData.orderId || orderData.id, provider);
  const response = {
    provider,
    trackingNumber: resolvedTrackingNumber,
    externalStatus: 'shipment_created',
  };

  console.log('[externalDeliveryService] createShipment', {
    orderId: orderData.orderId || orderData.id || null,
    provider: response.provider,
    trackingNumber: response.trackingNumber,
    destinationWilaya: orderData.shippingAddress?.wilaya || null,
  });

  return response;
};

const trackShipment = async (trackingNumber, provider) => {
  const response = {
    provider: String(provider || 'manual').trim() || 'manual',
    trackingNumber: String(trackingNumber || '').trim() || null,
    externalStatus: 'in_transit',
  };

  console.log('[externalDeliveryService] trackShipment', response);
  return response;
};

module.exports = {
  createShipment,
  trackShipment,
};
