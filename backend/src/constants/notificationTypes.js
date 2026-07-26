/**
 * v1 notification type strings (in-app + email triggers).
 * Keep in sync with frontend icon maps where needed.
 */

module.exports = {
  // Customer
  ORDER_PLACED: 'order_placed',
  ORDER_CONFIRMED: 'order_confirmed',
  PAYMENT_RECEIVED: 'payment_received',
  PAYMENT_FAILED: 'payment_failed',
  ORDER_SHIPPED: 'order_shipped',
  ORDER_DELIVERED: 'order_delivered',
  RETURN_SUBMITTED: 'return_submitted',
  /** Staff: return request awaiting admin approval */
  RETURN_PENDING_APPROVAL: 'return_pending_approval',

  // Staff / fan-out
  NEW_ORDER_READY: 'new_order_ready',
  NEW_ORDER_CREATED: 'new_order_created',
  PAYMENT_RECEIVED_STAFF: 'payment_received_staff',
  PAYMENT_FAILED_STAFF: 'payment_failed_staff',
  REFUND_REQUESTED: 'refund_requested',
  FINANCE_PAYMENT_PENDING: 'finance_payment_pending',
  FINANCE_DELIVERY_PAYMENT_REVIEW: 'finance_delivery_payment_review',
  LOW_STOCK: 'low_stock',
  OUT_OF_STOCK: 'out_of_stock',
  PROMOTION_ACTIVATED: 'promotion_activated',
  PROMOTION_DEACTIVATED: 'promotion_deactivated',
  USER_REGISTERED: 'user_registered',
};
