const { PrismaClient } = require('@prisma/client');
const { getRequestIp, logAudit, resolveAuditActor } = require('../utils/auditLogger');

const prisma = new PrismaClient();

const VALIDATED_PAYMENT_STATUSES = new Set(['validated', 'paid']);
const MANUALLY_VALIDATABLE_PAYMENT_STATUSES = new Set(['pending', 'initiated']);

const toSafeDate = (value) => {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getPaymentStatusFromOrder = (order) => {
  const explicitStatus = String(order?.paymentStatus || '').trim().toLowerCase();
  if (explicitStatus) {
    return explicitStatus;
  }

  if (order?.paymentMethod === 'cod') {
    return 'pending';
  }

  return 'pending';
};

const getPaymentProviderFromOrder = (order) =>
  order?.paymentMethod === 'edahabia' ? 'chargily' : 'manual';

const getCustomerName = (payment) => {
  const fullName = payment?.order?.shippingAddress?.fullName;
  if (fullName) {
    return fullName;
  }

  return [payment?.order?.user?.firstName, payment?.order?.user?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();
};

const getCustomerEmail = (payment) => payment?.order?.user?.email || null;

const normalizePaymentRecord = (payment) => ({
  ...payment,
  customerName: getCustomerName(payment),
  customerEmail: getCustomerEmail(payment),
  phone: payment?.order?.shippingAddress?.phone || null,
  orderReference: payment?.order?.orderNumber || payment?.order?.id || null,
  refunds: Array.isArray(payment?.refunds) ? payment.refunds : [],
});

const startOfDay = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

const endOfDay = (value) => {
  const date = new Date(value);
  date.setHours(23, 59, 59, 999);
  return date;
};

const buildPaymentFilters = (query = {}) => {
  const where = {};
  const andFilters = [];

  if (query.paymentMethod) {
    where.method = query.paymentMethod;
  }

  if (query.status) {
    where.status = query.status;
  }

  const from = toSafeDate(query.from);
  const to = toSafeDate(query.to);
  if (from || to) {
    where.createdAt = {};
    if (from) {
      where.createdAt.gte = startOfDay(from);
    }
    if (to) {
      where.createdAt.lte = endOfDay(to);
    }
  }

  const search = String(query.search || '').trim();
  const user = String(query.user || '').trim();

  if (search) {
    andFilters.push({
      OR: [
        {
          order: {
            is: {
              orderNumber: {
                contains: search,
                mode: 'insensitive',
              },
            },
          },
        },
        {
          order: {
            is: {
              user: {
                is: {
                  email: {
                    contains: search,
                    mode: 'insensitive',
                  },
                },
              },
            },
          },
        },
        {
          order: {
            is: {
              shippingAddress: {
                is: {
                  fullName: {
                    contains: search,
                    mode: 'insensitive',
                  },
                },
              },
            },
          },
        },
      ],
    });
  }

  if (user) {
    andFilters.push({
      OR: [
        {
          order: {
            is: {
              user: {
                is: {
                  email: {
                    contains: user,
                    mode: 'insensitive',
                  },
                },
              },
            },
          },
        },
        {
          order: {
            is: {
              shippingAddress: {
                is: {
                  fullName: {
                    contains: user,
                    mode: 'insensitive',
                  },
                },
              },
            },
          },
        },
      ],
    });
  }

  if (andFilters.length) {
    where.AND = andFilters;
  }

  return where;
};

const buildDefaultReportDates = (period) => {
  const days = Math.max(1, Number.parseInt(period, 10) || 30);
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - days);
  return { from, to };
};

const getBucketLabel = (date, granularity) => {
  const nextDate = new Date(date);

  if (granularity === 'monthly') {
    return `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`;
  }

  if (granularity === 'weekly') {
    const start = new Date(nextDate);
    const day = start.getDay();
    const diff = (day + 6) % 7;
    start.setDate(start.getDate() - diff);
    return start.toISOString().slice(0, 10);
  }

  return nextDate.toISOString().slice(0, 10);
};

const ensurePaymentRecords = async () => {
  const ordersWithoutPayments = await prisma.order.findMany({
    where: {
      payment: null,
    },
    select: {
      id: true,
      createdAt: true,
      paymentMethod: true,
      paymentStatus: true,
      total: true,
    },
  });

  for (const order of ordersWithoutPayments) {
    await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: getPaymentProviderFromOrder(order),
        method: order.paymentMethod,
        amount: order.total,
        status: getPaymentStatusFromOrder(order),
        createdAt: order.createdAt,
        paidAt: VALIDATED_PAYMENT_STATUSES.has(getPaymentStatusFromOrder(order))
          ? order.createdAt
          : null,
      },
    });
  }
};

const getPayments = async (req, res) => {
  try {
    await ensurePaymentRecords();

    const where = buildPaymentFilters(req.query);
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          order: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
              shippingAddress: true,
            },
          },
          refunds: {
            orderBy: { createdAt: 'desc' },
          },
        },
      }),
      prisma.payment.count({ where }),
    ]);

    res.json({
      data: payments.map(normalizePaymentRecord),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get finance payments error:', error);
    res.status(500).json({ error: 'Failed to get payment records' });
  }
};

const validatePayment = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const { id } = req.params;

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: {
        order: true,
      },
    });

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    if (VALIDATED_PAYMENT_STATUSES.has(payment.status)) {
      return res.status(400).json({ error: 'Payment is already marked as paid.' });
    }

    if (payment.status === 'refunded') {
      return res.status(400).json({ error: 'Refunded payments cannot be validated.' });
    }

    if (!MANUALLY_VALIDATABLE_PAYMENT_STATUSES.has(String(payment.status || '').toLowerCase())) {
      return res.status(400).json({ error: 'Only pending payments can be manually validated.' });
    }

    const updatedPayment = await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id },
        data: {
          status: 'paid',
          paidAt: new Date(),
        },
      });

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: 'paid',
        },
      });

      return tx.payment.findUnique({
        where: { id },
        include: {
          order: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
              shippingAddress: true,
            },
          },
          refunds: true,
        },
      });
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'VALIDATE_PAYMENT',
      entityType: 'payment',
      entityId: id,
      details: {
        orderId: payment.orderId,
        method: payment.method,
        amount: payment.amount,
      },
      ipAddress: getRequestIp(req),
    });

    res.json(normalizePaymentRecord(updatedPayment));
  } catch (error) {
    console.error('Validate payment error:', error);
    res.status(500).json({ error: 'Failed to validate payment' });
  }
};

const createRefund = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const paymentId = String(req.body?.paymentId || '').trim();
    const refundReason = String(req.body?.refundReason || req.body?.reason || '').trim();
    const requestedAmount = Number.parseInt(req.body?.refundAmount, 10);

    if (!paymentId) {
      return res.status(400).json({ error: 'Payment ID is required.' });
    }

    if (!refundReason) {
      return res.status(400).json({ error: 'Refund reason is required.' });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        order: true,
        refunds: true,
      },
    });

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found.' });
    }

    if (!VALIDATED_PAYMENT_STATUSES.has(payment.status)) {
      return res.status(400).json({ error: 'Only validated payments can be refunded.' });
    }

    const amount = Math.max(1, Number.isFinite(requestedAmount) ? requestedAmount : payment.amount);

    if (amount > payment.amount) {
      return res.status(400).json({ error: 'Refund amount cannot exceed the original payment.' });
    }

    const providerResponse =
      payment.provider === 'chargily'
        ? {
            provider: 'chargily',
            mode: 'mock',
            message: 'Chargily refund API not wired yet. Stored as internal refund.',
          }
        : {
            provider: payment.provider || 'manual',
            mode: 'manual',
            message: 'Manual refund stored internally.',
          };

    const result = await prisma.$transaction(async (tx) => {
      const refund = await tx.refund.create({
        data: {
          orderId: payment.orderId,
          paymentId: payment.id,
          amount,
          reason: refundReason,
          status: 'processed',
          providerResponse,
          processedById: actor.userId,
          processedByEmail: actor.userEmail,
        },
      });

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'refunded',
        },
      });

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: 'refunded',
          refundAmount: amount,
          refundReason,
          refundedAt: new Date(),
        },
      });

      return refund;
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'CREATE_REFUND',
      entityType: 'refund',
      entityId: result.id,
      details: {
        paymentId: payment.id,
        orderId: payment.orderId,
        amount,
        reason: refundReason,
      },
      ipAddress: getRequestIp(req),
    });

    res.status(201).json(result);
  } catch (error) {
    console.error('Create refund error:', error);
    res.status(500).json({ error: 'Failed to process refund' });
  }
};

const getReports = async (req, res) => {
  try {
    await ensurePaymentRecords();

    const explicitFrom = toSafeDate(req.query.from);
    const explicitTo = toSafeDate(req.query.to);
    const fallback = buildDefaultReportDates(req.query.period);
    const from = explicitFrom ? startOfDay(explicitFrom) : startOfDay(fallback.from);
    const to = explicitTo ? endOfDay(explicitTo) : endOfDay(fallback.to);
    const granularity = ['daily', 'weekly', 'monthly'].includes(req.query.granularity)
      ? req.query.granularity
      : 'daily';

    const [payments, refunds] = await Promise.all([
      prisma.payment.findMany({
        where: {
          createdAt: {
            gte: from,
            lte: to,
          },
        },
        include: {
          order: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
              shippingAddress: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.refund.findMany({
        where: {
          createdAt: {
            gte: from,
            lte: to,
          },
        },
        include: {
          order: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
              shippingAddress: true,
            },
          },
        },
      }),
    ]);

    const revenueBuckets = new Map();
    const paymentMethodMap = new Map();
    const customerMap = new Map();

    for (const payment of payments) {
      const normalized = normalizePaymentRecord(payment);
      const label = getBucketLabel(payment.paidAt || payment.createdAt, granularity);
      const amount = Number(payment.amount || 0);
      const realizedRevenue =
        VALIDATED_PAYMENT_STATUSES.has(payment.status) || payment.status === 'refunded'
          ? amount
          : 0;

      const existingBucket = revenueBuckets.get(label) || {
        period: label,
        revenue: 0,
        refunds: 0,
        netRevenue: 0,
      };

      existingBucket.revenue += realizedRevenue;
      existingBucket.netRevenue = existingBucket.revenue - existingBucket.refunds;
      revenueBuckets.set(label, existingBucket);

      const paymentMethod = payment.method || 'unknown';
      const existingMethod = paymentMethodMap.get(paymentMethod) || {
        method: paymentMethod,
        count: 0,
        amount: 0,
      };
      existingMethod.count += 1;
      existingMethod.amount += amount;
      paymentMethodMap.set(paymentMethod, existingMethod);

      const customerKey =
        normalized.customerEmail || normalized.customerName || normalized.order?.userId || 'guest';
      const existingCustomer = customerMap.get(customerKey) || {
        customer: normalized.customerName || 'Guest',
        email: normalized.customerEmail || '',
        spent: 0,
        orders: 0,
      };

      if (VALIDATED_PAYMENT_STATUSES.has(payment.status) || payment.status === 'refunded') {
        existingCustomer.spent += amount;
      }
      existingCustomer.orders += 1;
      customerMap.set(customerKey, existingCustomer);
    }

    for (const refund of refunds) {
      const label = getBucketLabel(refund.processedAt || refund.createdAt, granularity);
      const existingBucket = revenueBuckets.get(label) || {
        period: label,
        revenue: 0,
        refunds: 0,
        netRevenue: 0,
      };
      existingBucket.refunds += Number(refund.amount || 0);
      existingBucket.netRevenue = existingBucket.revenue - existingBucket.refunds;
      revenueBuckets.set(label, existingBucket);

      const customerKey =
        refund.order?.user?.email ||
        refund.order?.shippingAddress?.fullName ||
        refund.orderId;
      const existingCustomer = customerMap.get(customerKey);
      if (existingCustomer) {
        existingCustomer.spent -= Number(refund.amount || 0);
      }
    }

    const totalRevenue = Array.from(revenueBuckets.values()).reduce(
      (sum, bucket) => sum + bucket.revenue,
      0
    );
    const totalRefunds = Array.from(revenueBuckets.values()).reduce(
      (sum, bucket) => sum + bucket.refunds,
      0
    );

    res.json({
      summary: {
        totalRevenue,
        totalRefunds,
        netRevenue: totalRevenue - totalRefunds,
        transactionCount: payments.length,
      },
      revenueOverTime: Array.from(revenueBuckets.values()).sort((left, right) =>
        left.period.localeCompare(right.period)
      ),
      paymentMethodBreakdown: Array.from(paymentMethodMap.values()).sort(
        (left, right) => right.amount - left.amount
      ),
      topCustomers: Array.from(customerMap.values())
        .sort((left, right) => right.spent - left.spent)
        .slice(0, 10),
    });
  } catch (error) {
    console.error('Get finance reports error:', error);
    res.status(500).json({ error: 'Failed to get finance reports' });
  }
};

module.exports = {
  getPayments,
  validatePayment,
  createRefund,
  getReports,
};
