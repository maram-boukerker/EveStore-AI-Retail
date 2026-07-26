const { PrismaClient } = require('@prisma/client');
const config = require('../config');
const {
  createChargilyCheckout,
  getChargilyCheckout,
  isChargilyConfigured,
  verifyChargilySignature,
  listMissingChargilyCredentialEnvNames,
} = require('../services/chargilyService');
const { generateInvoiceForOrder, loadOrderForInvoice } = require('../services/invoiceService');
const notificationService = require('../services/notificationService');
const { maybeSendEmail, CHANNEL } = require('../services/notificationEmailBridge');
const NT = require('../constants/notificationTypes');
const { sendEmail } = require('../utils/emailService');

const prisma = new PrismaClient();
const STAFF_ORDER_ROLES = ['admin', 'delivery_manager', 'finance_manager'];
const SUCCESS_PAYMENT_STATUSES = new Set(['paid', 'validated']);
const FAILED_PAYMENT_STATUSES = new Set(['failed', 'canceled', 'cancelled', 'expired']);

const isPrivateOrLocalHostname = (hostname = '') => {
  const host = String(hostname || '').trim().toLowerCase();
  if (!host) {
    return true;
  }
  if (host === 'localhost' || host === '0.0.0.0' || host === '::1' || host.endsWith('.local')) {
    return true;
  }
  if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host)) {
    return true;
  }
  const private172 = host.match(/^172\.(\d{1,3})\./);
  if (private172) {
    const second = Number(private172[1]);
    if (second >= 16 && second <= 31) {
      return true;
    }
  }
  return false;
};

const isPublicWebhookUrl = (value = '') => {
  try {
    const parsed = new URL(String(value || '').trim());
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return false;
    }
    return !isPrivateOrLocalHostname(parsed.hostname);
  } catch {
    return false;
  }
};

const restockOrderItems = async (tx, order) => {
  for (const item of order.items || []) {
    await tx.product.update({
      where: { id: item.productId },
      data: {
        stock: {
          increment: item.quantity,
        },
      },
    });
  }
};

const isValidEmail = (value = '') => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

const resolveOrderIdFromMetadata = (metadata) => {
  if (!metadata) {
    return null;
  }

  if (typeof metadata === 'string') {
    try {
      const parsed = JSON.parse(metadata);
      return parsed?.orderId ? String(parsed.orderId) : null;
    } catch {
      return null;
    }
  }

  if (typeof metadata === 'object' && metadata.orderId) {
    return String(metadata.orderId);
  }

  return null;
};

const findPaymentForChargilyPayload = async (checkoutId, orderId) => {
  const lookupConditions = [];

  if (checkoutId) {
    lookupConditions.push({ checkoutId });
    lookupConditions.push({ order: { paymentId: checkoutId } });
  }

  if (orderId) {
    lookupConditions.push({ orderId });
  }

  if (!lookupConditions.length) {
    return null;
  }

  return prisma.payment.findFirst({
    where: {
      OR: lookupConditions,
    },
    include: {
      order: {
        include: {
          items: true,
        },
      },
    },
  });
};

const processChargilyPaymentUpdate = async (paymentRecord, payload, { eventType, status }) => {
  const paymentStatus = String(paymentRecord.status || '').toLowerCase();
  const orderPaymentStatus = String(paymentRecord.order?.paymentStatus || '').toLowerCase();
  const orderStatus = String(paymentRecord.order?.status || '').toLowerCase();
  const alreadySucceeded =
    SUCCESS_PAYMENT_STATUSES.has(paymentStatus) || SUCCESS_PAYMENT_STATUSES.has(orderPaymentStatus);
  const alreadyFailed =
    FAILED_PAYMENT_STATUSES.has(paymentStatus) ||
    FAILED_PAYMENT_STATUSES.has(orderPaymentStatus) ||
    orderStatus === 'cancelled';
  const normalizedEvent = String(eventType || '').toLowerCase();
  const normalizedStatus = String(status || '').toLowerCase();
  const isPaidEvent =
    normalizedEvent === 'checkout.paid' ||
    normalizedStatus === 'paid' ||
    normalizedStatus === 'completed';
  const isFailureEvent =
    ['checkout.failed', 'checkout.canceled', 'checkout.cancelled', 'checkout.expired'].includes(
      normalizedEvent
    ) || FAILED_PAYMENT_STATUSES.has(normalizedStatus);

  if (isPaidEvent) {
    if (alreadySucceeded) {
      return { received: true, status: 'validated', idempotent: true };
    }

    await handleSuccessfulPayment(paymentRecord, payload);
    return { received: true, status: 'validated' };
  }

  if (isFailureEvent) {
    if (alreadySucceeded) {
      return { received: true, status: 'validated', idempotent: true };
    }

    if (alreadyFailed) {
      return { received: true, status: 'failed', idempotent: true };
    }

    await handleFailedPayment(paymentRecord, payload);
    return { received: true, status: 'failed' };
  }

  await prisma.payment.update({
    where: { id: paymentRecord.id },
    data: {
      webhookPayload: payload,
    },
  });

  return { received: true, status: 'ignored' };
};

const initiateChargilyPayment = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const userRole = req.user?.role;
    const { orderId, amount, customerEmail } = req.body || {};
    const canViewAllOrders = STAFF_ORDER_ROLES.includes(userRole) || userRole === 'admin';

    const skipWebhookPublicCheck =
      ['1', 'true', 'yes'].includes(
        String(process.env.CHARGILY_SKIP_WEBHOOK_PUBLIC_CHECK || '').trim().toLowerCase()
      );

    if (!orderId || amount === undefined || amount === null || !customerEmail) {
      console.warn('[Chargily] initiate validation failed: missing orderId, amount, or customerEmail');
      return res.status(400).json({
        code: 'CHARGILY_PAYLOAD_INVALID',
        error: 'Order ID, amount, and customer email are required.',
      });
    }

    if (!isValidEmail(customerEmail)) {
      console.warn('[Chargily] initiate validation failed: invalid customerEmail shape');
      return res.status(400).json({
        code: 'CHARGILY_PAYLOAD_INVALID',
        error: 'A valid customer email is required.',
      });
    }

    if (!isChargilyConfigured()) {
      const missing = listMissingChargilyCredentialEnvNames();
      console.warn('[Chargily] CHARGILY_CONFIG_MISSING — set one of:', missing.join(' or '));
      return res.status(503).json({
        code: 'CHARGILY_CONFIG_MISSING',
        error: 'Chargily credentials are not configured. Set CHARGILY_SECRET (recommended) or CHARGILY_API_KEY for Bearer auth.',
        missingEnv: missing,
      });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        shippingAddress: true,
        payment: true,
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    if (!canViewAllOrders && order.userId && order.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized to pay for this order.' });
    }

    if (order.paymentMethod !== 'edahabia') {
      return res.status(400).json({ error: 'This order is not configured for Dahabia payment.' });
    }

    if (['validated', 'paid'].includes(order.paymentStatus)) {
      return res.status(400).json({ error: 'This order has already been paid.' });
    }

    if (order.payment?.checkoutUrl && ['pending', 'initiated'].includes(order.payment?.status)) {
      return res.json({
        redirectUrl: order.payment.checkoutUrl,
        checkoutId: order.payment.checkoutId,
      });
    }

    const amountNum = Number(amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0 || !Number.isInteger(amountNum)) {
      console.warn('[Chargily] initiate validation failed: invalid amount', {
        amountType: typeof amount,
      });
      return res.status(400).json({
        code: 'CHARGILY_AMOUNT_INVALID',
        error: 'Amount must be a positive integer (DA).',
      });
    }

    const orderTotal = Number(order.total);
    if (amountNum !== orderTotal) {
      console.warn('[Chargily] initiate validation failed: amount does not match order total', {
        orderId: order.id,
      });
      return res.status(400).json({
        code: 'CHARGILY_AMOUNT_MISMATCH',
        error: 'Payment amount does not match the order total.',
      });
    }

    const successUrl = `${config.frontendUrl}/order-confirmation?orderId=${order.id}&payment=success`;
    const failureUrl = `${config.frontendUrl}/order-confirmation?orderId=${order.id}&payment=failed`;
    const webhookUrl = `${config.backendPublicUrl}/api/payments/chargily/webhook`;
    if (!skipWebhookPublicCheck && !isPublicWebhookUrl(webhookUrl)) {
      console.warn(
        '[Chargily] CHARGILY_WEBHOOK_URL_NOT_PUBLIC — BACKEND_PUBLIC_URL must be a public URL (HTTPS recommended) so Chargily can reach webhooks',
        {
          hostnameHint: (() => {
            try {
              return new URL(webhookUrl).hostname;
            } catch {
              return 'invalid_url';
            }
          })(),
        }
      );
      return res.status(422).json({
        code: 'CHARGILY_WEBHOOK_URL_NOT_PUBLIC',
        error:
          'BACKEND_PUBLIC_URL must point to a publicly reachable backend URL (use HTTPS + ngrok or similar in development) so Chargily can POST webhooks.',
      });
    }

    if (skipWebhookPublicCheck) {
      console.warn(
        '[Chargily] CHARGILY_SKIP_WEBHOOK_PUBLIC_CHECK is enabled — webhooks may not work; dev/demo only'
      );
    }

    let checkout;
    try {
      checkout = await createChargilyCheckout({
        amount: amountNum,
        customerEmail,
        description: `EveStore order ${order.orderNumber}`,
        successUrl,
        failureUrl,
        webhookUrl,
        metadata: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          userId: order.userId || '',
        },
      });
    } catch (providerErr) {
      if (providerErr.code === 'CHARGILY_CONFIG_MISSING') {
        const missing = listMissingChargilyCredentialEnvNames();
        console.warn('[Chargily] CHARGILY_CONFIG_MISSING during create', { missingEnv: missing });
        return res.status(503).json({
          code: 'CHARGILY_CONFIG_MISSING',
          error: 'Chargily credentials are not configured.',
          missingEnv: missing,
        });
      }

      if (providerErr.code === 'CHARGILY_PROVIDER_ERROR') {
        console.error('[Chargily] CHARGILY_PROVIDER_ERROR', {
          providerStatus: providerErr.providerStatus,
          providerHint: providerErr.providerHint,
          providerMessage: providerErr.providerMessage,
        });
        return res.status(502).json({
          code: 'CHARGILY_PROVIDER_ERROR',
          error: 'Chargily rejected or failed to create the checkout.',
          providerStatus: providerErr.providerStatus ?? undefined,
          providerHint: providerErr.providerHint ?? undefined,
          providerMessage: providerErr.providerMessage ?? undefined,
        });
      }

      throw providerErr;
    }

    const checkoutId = checkout?.id || checkout?.data?.id || null;
    const checkoutUrl = checkout?.checkout_url || checkout?.url || checkout?.checkoutUrl || null;

    if (!checkoutUrl) {
      console.error('[Chargily] CHARGILY_INVALID_RESPONSE — missing checkout_url', {
        checkoutId,
        keys: checkout && typeof checkout === 'object' ? Object.keys(checkout).slice(0, 20) : [],
      });
      return res.status(502).json({
        code: 'CHARGILY_INVALID_RESPONSE',
        error: 'Chargily returned a response without a checkout URL.',
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.payment.upsert({
        where: { orderId: order.id },
        update: {
          method: 'edahabia',
          amount: amountNum,
          status: 'initiated',
          checkoutId,
          checkoutUrl,
          rawResponse: checkout,
        },
        create: {
          orderId: order.id,
          method: 'edahabia',
          amount: amountNum,
          status: 'initiated',
          checkoutId,
          checkoutUrl,
          rawResponse: checkout,
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: {
          paymentId: checkoutId,
          paymentStatus: 'initiated',
        },
      });
    });

    console.log('[Chargily] checkout created', {
      orderId: order.id,
      checkoutId,
      webhookUrl,
    });

    return res.json({
      redirectUrl: checkoutUrl,
      checkoutId,
    });
  } catch (error) {
    console.error('[Chargily] initiate unexpected error:', error?.message || error);
    return res.status(500).json({
      code: 'CHARGILY_INTERNAL_ERROR',
      error: 'Unable to initiate Chargily payment.',
    });
  }
};

const handleSuccessfulPayment = async (paymentRecord, payload) => {
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: paymentRecord.id },
      data: {
        status: 'validated',
        transactionId:
          payload?.payment_id || payload?.invoice_id || payload?.transaction_id || paymentRecord.transactionId,
        paidAt: new Date(),
        webhookPayload: payload,
      },
    });

    await tx.order.update({
      where: { id: paymentRecord.orderId },
      data: {
        status: 'confirmed',
        paymentStatus: 'validated',
        paymentId: payload?.payment_id || payload?.invoice_id || paymentRecord.checkoutId || paymentRecord.transactionId,
      },
    });
  });

  await generateInvoiceForOrder(prisma, paymentRecord.orderId, { force: true });

  const order = await prisma.order.findUnique({
    where: { id: paymentRecord.orderId },
    select: { id: true, orderNumber: true, userId: true, total: true },
  });

  if (order?.userId) {
    await notificationService.notifyUser(
      order.userId,
      NT.PAYMENT_RECEIVED,
      'Payment Received',
      `Your payment for order #${order.orderNumber} was successful.`,
      { orderId: order.id, orderNumber: order.orderNumber, href: `/track/${order.orderNumber}` }
    );

    const user = await prisma.user.findUnique({ where: { id: order.userId } });
    if (user?.email) {
      await maybeSendEmail(order.userId, CHANNEL.TRANSACTIONAL, () =>
        sendEmail({
          to: user.email,
          subject: `Payment confirmed — Order #${order.orderNumber} - EveStore`,
          html: `<p>Dear ${user.firstName || 'Customer'},</p>
<p>We've received your payment for order #${order.orderNumber}.</p>
<p>Total: ${(order.total / 100).toFixed(2)} DA</p>
<p>We'll notify you when your order ships.</p>
<p>Best regards,<br>EveStore Team</p>`,
        })
      );
    }
  }

  await notificationService.notifyRole(
    'finance_manager',
    NT.PAYMENT_RECEIVED_STAFF,
    'Payment Received',
    `Payment validated for order #${order?.orderNumber || paymentRecord.orderId}`,
    { orderId: order?.id, orderNumber: order?.orderNumber }
  );
};

const handleFailedPayment = async (paymentRecord, payload) => {
  const order = await loadOrderForInvoice(prisma, paymentRecord.orderId);

  if (!order || order.status === 'cancelled') {
    return;
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: paymentRecord.id },
      data: {
        status: 'failed',
        webhookPayload: payload,
      },
    });

    if (order.status === 'pending') {
      await restockOrderItems(tx, order);
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: 'cancelled',
          paymentStatus: 'failed',
        },
      });
      return;
    }

    await tx.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'failed',
      },
    });
  });

  const refreshed = await prisma.order.findUnique({
    where: { id: order.id },
    select: { id: true, orderNumber: true, userId: true },
  });

  if (refreshed?.userId) {
    await notificationService.notifyUser(
      refreshed.userId,
      NT.PAYMENT_FAILED,
      'Payment Failed',
      `Payment for order #${refreshed.orderNumber} could not be completed.`,
      { orderId: refreshed.id, orderNumber: refreshed.orderNumber, href: `/order-confirmation?orderId=${refreshed.id}` }
    );

    const user = await prisma.user.findUnique({ where: { id: refreshed.userId } });
    if (user?.email) {
      await maybeSendEmail(refreshed.userId, CHANNEL.TRANSACTIONAL, () =>
        sendEmail({
          to: user.email,
          subject: `Payment issue — Order #${refreshed.orderNumber} - EveStore`,
          html: `<p>Dear ${user.firstName || 'Customer'},</p>
<p>We couldn't confirm payment for order #${refreshed.orderNumber}. You can try again from your order page.</p>
<p>Best regards,<br>EveStore Team</p>`,
        })
      );
    }
  }

  await notificationService.notifyRole(
    'finance_manager',
    NT.PAYMENT_FAILED_STAFF,
    'Payment Failed',
    `Payment failed for order #${refreshed?.orderNumber || order.orderNumber}`,
    { orderId: refreshed?.id || order.id, orderNumber: refreshed?.orderNumber || order.orderNumber }
  );
};

const chargilyWebhook = async (req, res) => {
  try {
    console.log('[Chargily] webhook hit', {
      path: req.originalUrl,
      hasRawBody: Boolean(req.rawBody),
    });

    const signature =
      req.headers.signature ||
      req.headers['x-signature'] ||
      req.headers['x-chargily-signature'];

    if (!req.rawBody) {
      console.warn(
        '[Chargily] webhook missing req.rawBody — signature verification may fail. Ensure express.json verify runs before this route.'
      );
    }

    const rawBody = req.rawBody || JSON.stringify(req.body || {});
    const signatureValid = verifyChargilySignature(rawBody, signature);
    console.log('[Chargily] webhook signature', {
      valid: signatureValid,
      hasSignatureHeader: Boolean(signature),
    });

    if (!signatureValid) {
      return res.status(401).json({ error: 'Invalid webhook signature.' });
    }

    const eventType = String(req.body?.type || '').toLowerCase();
    const payload = req.body?.data || req.body;
    const status = String(payload?.status || '').toLowerCase();
    const orderId = resolveOrderIdFromMetadata(payload?.metadata);
    const checkoutId = payload?.id || null;
    console.log('[Chargily] webhook received', { eventType, checkoutId, orderId, status });

    const paymentRecord = await findPaymentForChargilyPayload(checkoutId, orderId);

    if (!paymentRecord) {
      console.warn('[Chargily] webhook ignored — payment not found', { checkoutId, orderId });
      return res.status(200).json({ received: true, ignored: true, reason: 'payment_not_found' });
    }

    const result = await processChargilyPaymentUpdate(paymentRecord, payload, { eventType, status });

    if (result.status === 'validated' && !result.idempotent) {
      console.log('[Chargily] order/payment updated', {
        orderId: paymentRecord.orderId,
        checkoutId: paymentRecord.checkoutId,
        paymentStatus: 'validated',
        source: 'webhook',
      });
    }

    return res.json(result);
  } catch (error) {
    console.error('Chargily webhook error:', error);
    return res.status(500).json({ error: 'Webhook handling failed.' });
  }
};

const syncChargilyPayment = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const userRole = req.user?.role;
    const { orderId } = req.body || {};
    const canViewAllOrders = STAFF_ORDER_ROLES.includes(userRole) || userRole === 'admin';

    if (!orderId) {
      return res.status(400).json({ error: 'Order ID is required.' });
    }

    if (!isChargilyConfigured()) {
      return res.status(503).json({
        code: 'CHARGILY_CONFIG_MISSING',
        error: 'Chargily credentials are not configured.',
      });
    }

    const paymentRecord = await prisma.payment.findUnique({
      where: { orderId },
      include: {
        order: {
          include: {
            items: true,
          },
        },
      },
    });

    if (!paymentRecord) {
      return res.status(404).json({ error: 'Payment not found for this order.' });
    }

    if (
      !canViewAllOrders &&
      paymentRecord.order?.userId &&
      paymentRecord.order.userId !== userId
    ) {
      return res.status(403).json({ error: 'Not authorized to sync this payment.' });
    }

    if (!paymentRecord.checkoutId) {
      return res.status(400).json({ error: 'No Chargily checkout is linked to this order.' });
    }

    const checkout = await getChargilyCheckout(paymentRecord.checkoutId);
    const status = String(checkout?.status || '').toLowerCase();
    console.log('[Chargily] sync checkout status', {
      orderId,
      checkoutId: paymentRecord.checkoutId,
      status,
    });

    const result = await processChargilyPaymentUpdate(paymentRecord, checkout, {
      eventType: status === 'paid' ? 'checkout.paid' : '',
      status,
    });

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        shippingAddress: true,
        promotion: true,
        payment: true,
      },
    });

    return res.json({
      ...result,
      source: 'sync',
      order,
    });
  } catch (error) {
    if (error.code === 'CHARGILY_PROVIDER_ERROR') {
      return res.status(502).json({
        code: 'CHARGILY_PROVIDER_ERROR',
        error: 'Unable to verify payment status with Chargily.',
      });
    }

    console.error('[Chargily] sync error:', error);
    return res.status(500).json({ error: 'Unable to sync Chargily payment.' });
  }
};

module.exports = {
  initiateChargilyPayment,
  chargilyWebhook,
  syncChargilyPayment,
};
