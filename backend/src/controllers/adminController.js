const { PrismaClient } = require('@prisma/client');
const { logAudit, resolveAuditActor, getRequestIp } = require('../utils/auditLogger');
const {
  FEATURE_FLAG_KEYS,
  getFeatureFlags: getFeatureFlagsState,
  setFeatureFlag,
} = require('../services/featureFlagService');
const { getShippingConfig } = require('../services/shippingService');

const prisma = new PrismaClient();
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const notificationDateSorter = (left, right) =>
  new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();

const getThirtyDaysAgo = () => new Date(Date.now() - THIRTY_DAYS_MS);

const getDisplayName = (value, fallback = 'Unknown') => {
  if (typeof value === 'string') {
    return value;
  }

  if (value && typeof value === 'object') {
    return value.en || value.fr || value.ar || fallback;
  }

  return fallback;
};

const getSessionDeviceLabel = (userAgent) => {
  if (!userAgent) {
    return 'Unknown device';
  }

  const normalized = userAgent.toLowerCase();

  if (normalized.includes('iphone')) return 'iPhone';
  if (normalized.includes('ipad')) return 'iPad';
  if (normalized.includes('android')) return 'Android device';
  if (normalized.includes('macintosh') || normalized.includes('mac os')) return 'Mac';
  if (normalized.includes('windows')) return 'Windows PC';
  if (normalized.includes('linux')) return 'Linux device';

  return userAgent.slice(0, 80);
};

const buildFailedLoginWhere = ({ email, from, to }) => {
  const where = {};

  if (email) {
    where.email = {
      contains: String(email).trim().toLowerCase(),
      mode: 'insensitive',
    };
  }

  if (from || to) {
    where.timestamp = {};

    if (from) {
      const fromDate = new Date(from);
      if (String(from).length <= 10) {
        fromDate.setHours(0, 0, 0, 0);
      }
      where.timestamp.gte = fromDate;
    }

    if (to) {
      const toDate = new Date(to);
      if (String(to).length <= 10) {
        toDate.setHours(23, 59, 59, 999);
      }
      where.timestamp.lte = toDate;
    }
  }

  return where;
};

const notificationHrefByRole = {
  admin: {
    order: '/admin/orders',
    lowStock: '/admin/products',
    productUpdate: '/admin/audit-logs',
  },
  catalogue_manager: {
    order: '/catalogue',
    lowStock: '/catalogue/products',
    productUpdate: '/catalogue/products',
  },
  finance_manager: {
    order: '/finance/payments',
    lowStock: '/finance/reports',
    productUpdate: '/finance/reports',
  },
  marketing_manager: {
    order: '/marketing',
    lowStock: '/marketing',
    productUpdate: '/marketing',
  },
  delivery_manager: {
    order: '/delivery/orders',
    lowStock: '/delivery',
    productUpdate: '/delivery',
  },
  ar_3d_developer: {
    order: '/admin/ar-content',
    lowStock: '/admin/ar-content',
    productUpdate: '/admin/ar-content',
  },
};

const buildAuditActionFilter = (action) => {
  const normalized = String(action || '').trim().toLowerCase();

  if (!normalized) {
    return null;
  }

  const actionMatchers = {
    login: 'LOGIN',
    logout: 'LOGOUT',
    create: 'CREATE',
    update: 'UPDATE',
    delete: 'DELETE',
    settings: 'SETTINGS',
  };

  const needle = actionMatchers[normalized] || normalized.toUpperCase();
  return {
    action: {
      contains: needle,
      mode: 'insensitive',
    },
  };
};

const getStats = async (req, res) => {
  try {
    const thirtyDaysAgo = getThirtyDaysAgo();
    const [
      totalUsers,
      totalProducts,
      totalOrders,
      totalRevenue,
      pendingOrders,
      deliveredOrders,
      lowStockProducts,
      outOfStockProducts,
      activeSessions,
      recentOrdersByUser,
      arEnabledProducts,
      threeDModelsLinked,
      realtimeArExperiences,
      aiTryOnAttempts,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.product.count({ where: { isActive: true } }),
      prisma.order.count(),
      prisma.order.aggregate({
        where: { status: 'delivered' },
        _sum: { total: true }
      }),
      prisma.order.count({ where: { status: 'pending' } }),
      prisma.order.count({ where: { status: 'delivered' } }),
      prisma.product.count({
        where: {
          isActive: true,
          stock: {
            gt: 0,
            lt: 5,
          },
        },
      }),
      prisma.product.count({
        where: {
          isActive: true,
          stock: 0,
        },
      }),
      prisma.refreshToken.count({
        where: {
          expiresAt: { gt: new Date() },
        },
      }),
      prisma.order.groupBy({
        by: ['userId'],
        where: {
          userId: { not: null },
          createdAt: { gte: thirtyDaysAgo },
        },
        _count: {
          _all: true,
        },
      }),
      prisma.product.count({
        where: {
          isActive: true,
          arLevel: {
            not: 'none',
          },
        },
      }),
      prisma.product.count({
        where: {
          isActive: true,
          has3DModel: true,
        },
      }),
      prisma.product.count({
        where: {
          isActive: true,
          realtimeMode: {
            not: 'none',
          },
        },
      }),
      prisma.aiTryOn.count(),
    ]);

    const activeUsersLast30Days = recentOrdersByUser.length;
    const repeatCustomersLast30Days = recentOrdersByUser.filter(
      (entry) => (entry._count?._all || 0) >= 2
    ).length;
    const averageOrdersPerActiveUser = activeUsersLast30Days
      ? Number(
          (
            recentOrdersByUser.reduce(
              (sum, entry) => sum + (entry._count?._all || 0),
              0
            ) / activeUsersLast30Days
          ).toFixed(1)
        )
      : 0;

    res.json({
      totalUsers,
      totalProducts,
      totalOrders,
      totalRevenue: totalRevenue._sum.total || 0,
      pendingOrders,
      deliveredOrders,
      lowStockProducts,
      outOfStockProducts,
      activeSessions,
      activeUsersLast30Days,
      repeatCustomersLast30Days,
      averageOrdersPerActiveUser,
      arEnabledProducts,
      threeDModelsLinked,
      realtimeArExperiences,
      aiTryOnAttempts,
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
};

const getSettings = async (req, res) => {
  try {
    let settings = await prisma.settings.findUnique({
      where: { id: 'default' }
    });

    if (!settings) {
      settings = await prisma.settings.create({
        data: { id: 'default' }
      });
    }

    res.json(settings);
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Failed to get settings' });
  }
};

const updateSettings = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const {
      storeName,
      storeDescription,
      freeShippingThreshold,
      standardShippingFee,
      expressShippingFee,
      collectionPointFee,
      estimatedDeliveryDays,
      chatbotEnabled
    } = req.body;

    const settings = await prisma.settings.upsert({
      where: { id: 'default' },
      update: {
        storeName,
        storeDescription,
        freeShippingThreshold,
        standardShippingFee,
        expressShippingFee,
        collectionPointFee,
        estimatedDeliveryDays,
        chatbotEnabled
      },
      create: {
        id: 'default',
        storeName,
        storeDescription,
        freeShippingThreshold,
        standardShippingFee,
        expressShippingFee,
        collectionPointFee,
        estimatedDeliveryDays,
        chatbotEnabled
      }
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'UPDATE_SETTINGS',
      entityType: 'settings',
      details: { storeName },
      ipAddress: getRequestIp(req),
    });

    res.json(settings);
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
};

const getDeliverySettings = async (req, res) => {
  try {
    const settings = await prisma.settings.upsert({
      where: { id: 'default' },
      update: {},
      create: { id: 'default' },
    });

    res.json({
      estimatedDeliveryDays: settings.estimatedDeliveryDays || 3,
      freeShippingThreshold: settings.freeShippingThreshold,
      standardShippingFee: settings.standardShippingFee,
    });
  } catch (error) {
    console.error('Get delivery settings error:', error);
    res.status(500).json({ error: 'Failed to get delivery settings' });
  }
};

const updateDeliverySettings = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const estimatedDeliveryDays = Math.max(1, Number.parseInt(req.body?.estimatedDeliveryDays, 10) || 3);

    const settings = await prisma.settings.upsert({
      where: { id: 'default' },
      update: {
        estimatedDeliveryDays,
      },
      create: {
        id: 'default',
        estimatedDeliveryDays,
      },
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'UPDATE_DELIVERY_SETTINGS',
      entityType: 'delivery_settings',
      entityId: 'default',
      details: {
        estimatedDeliveryDays,
      },
      ipAddress: getRequestIp(req),
    });

    res.json({
      estimatedDeliveryDays: settings.estimatedDeliveryDays,
      freeShippingThreshold: settings.freeShippingThreshold,
      standardShippingFee: settings.standardShippingFee,
    });
  } catch (error) {
    console.error('Update delivery settings error:', error);
    res.status(500).json({ error: 'Failed to update delivery settings' });
  }
};

const getDeliveryZones = async (req, res) => {
  try {
    const config = await getShippingConfig(prisma);
    res.json({
      data: config.zones,
      settings: {
        freeShippingThreshold: config.freeShippingThreshold,
        standardShippingFee: config.standardShippingFee,
        estimatedDeliveryDays: config.estimatedDeliveryDays,
      },
    });
  } catch (error) {
    console.error('Get delivery zones error:', error);
    res.status(500).json({ error: 'Failed to get delivery zones' });
  }
};

const updateDeliveryZone = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const { id } = req.params;
    const existingZone = await prisma.deliveryZone.findUnique({
      where: { id },
    });

    if (!existingZone) {
      return res.status(404).json({ error: 'Delivery zone not found' });
    }

    const nextFee = Number.parseInt(req.body?.fee, 10);
    const nextThreshold =
      req.body?.freeShippingThreshold === '' || req.body?.freeShippingThreshold == null
        ? null
        : Number.parseInt(req.body.freeShippingThreshold, 10);

    const updatedZone = await prisma.deliveryZone.update({
      where: { id },
      data: {
        fee: Number.isFinite(nextFee) ? Math.max(0, nextFee) : existingZone.fee,
        freeShippingThreshold: Number.isFinite(nextThreshold) ? Math.max(0, nextThreshold) : null,
        isActive:
          typeof req.body?.isActive === 'boolean' ? req.body.isActive : existingZone.isActive,
      },
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'UPDATE_DELIVERY_ZONE',
      entityType: 'delivery_zone',
      entityId: updatedZone.id,
      details: {
        wilaya: updatedZone.wilaya,
        fee: updatedZone.fee,
        freeShippingThreshold: updatedZone.freeShippingThreshold,
        isActive: updatedZone.isActive,
      },
      ipAddress: getRequestIp(req),
    });

    res.json(updatedZone);
  } catch (error) {
    console.error('Update delivery zone error:', error);
    res.status(500).json({ error: 'Failed to update delivery zone' });
  }
};

const getFeatureFlags = async (req, res) => {
  try {
    const flags = await getFeatureFlagsState();
    res.json(flags);
  } catch (error) {
    console.error('Get feature flags error:', error);
    res.status(500).json({ error: 'Failed to get feature flags' });
  }
};

const updateFeatureFlagSetting = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const { key } = req.params;
    const { enabled } = req.body || {};

    if (!FEATURE_FLAG_KEYS.includes(key)) {
      return res.status(404).json({ error: 'Feature flag not found' });
    }

    if (typeof enabled !== 'boolean') {
      return res.status(400).json({ error: 'Enabled must be a boolean value' });
    }

    const updated = await setFeatureFlag(key, enabled);

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'UPDATE_FEATURE_FLAG',
      entityType: 'feature_flag',
      entityId: updated.key,
      details: {
        key: updated.key,
        enabled: updated.enabled,
      },
      ipAddress: getRequestIp(req),
    });

    res.json({
      key: updated.key,
      enabled: updated.enabled,
      flags: await getFeatureFlagsState(),
    });
  } catch (error) {
    console.error('Update feature flag error:', error);
    res.status(500).json({ error: 'Failed to update feature flag' });
  }
};

const getAuditLogs = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      action,
      userId,
      userEmail,
      search,
      from,
      to,
    } = req.query;
    const parsedPage = parseInt(page, 10);
    const parsedLimit = parseInt(limit, 10);
    const skip = (parsedPage - 1) * parsedLimit;

    const andFilters = [];

    if (userId) {
      andFilters.push({ userId });
    }

    if (userEmail) {
      andFilters.push({
        userEmail: {
          contains: userEmail,
          mode: 'insensitive',
        },
      });
    }

    const actionFilter = buildAuditActionFilter(action);
    if (actionFilter) {
      andFilters.push(actionFilter);
    }

    if (search) {
      andFilters.push({
        OR: [
          {
            userEmail: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            action: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            entityType: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            entityId: {
              contains: search,
              mode: 'insensitive',
            },
          },
        ],
      });
    }

    if (from || to) {
      const createdAt = {};
      if (from) {
        createdAt.gte = new Date(from);
      }
      if (to) {
        createdAt.lte = new Date(to);
      }
      andFilters.push({ createdAt });
    }

    const where = andFilters.length ? { AND: andFilters } : {};

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip,
        take: parsedLimit,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.auditLog.count({ where })
    ]);

    res.json({
      data: logs,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        pages: Math.ceil(total / parsedLimit),
        totalPages: Math.ceil(total / parsedLimit),
      }
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ error: 'Failed to get audit logs' });
  }
};

const getActiveSessions = async (req, res) => {
  try {
    const sessions = await prisma.refreshToken.findMany({
      where: {
        expiresAt: { gt: new Date() },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            avatar: true,
          },
        },
      },
      orderBy: [{ lastUsedAt: 'desc' }, { createdAt: 'desc' }],
    });

    res.json({
      data: sessions.map((session) => ({
        id: session.id,
        tokenId: session.id,
        userId: session.userId,
        user: session.user,
        userAgent: session.userAgent,
        ipAddress: session.ipAddress,
        device: getSessionDeviceLabel(session.userAgent),
        lastActivity: session.lastUsedAt || session.createdAt,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
        isCurrentUser: session.userId === req.user?.userId,
      })),
    });
  } catch (error) {
    console.error('Get active sessions error:', error);
    res.status(500).json({ error: 'Failed to get active sessions' });
  }
};

const revokeSession = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const { id } = req.params;

    const session = await prisma.refreshToken.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    await prisma.refreshToken.delete({
      where: { id },
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'REVOKE_SESSION',
      entityType: 'session',
      entityId: session.id,
      details: {
        targetUserId: session.userId,
        targetEmail: session.user?.email || null,
        ipAddress: session.ipAddress,
        userAgent: session.userAgent,
      },
      ipAddress: getRequestIp(req),
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Revoke session error:', error);
    res.status(500).json({ error: 'Failed to revoke session' });
  }
};

const getFailedLogins = async (req, res) => {
  try {
    const { email, from, to, page = 1, limit = 100 } = req.query;
    const parsedPage = Number.parseInt(page, 10) || 1;
    const parsedLimit = Math.min(Number.parseInt(limit, 10) || 100, 250);
    const where = buildFailedLoginWhere({ email, from, to });

    const [attempts, total] = await Promise.all([
      prisma.failedLoginAttempt.findMany({
        where,
        skip: (parsedPage - 1) * parsedLimit,
        take: parsedLimit,
        orderBy: { timestamp: 'desc' },
      }),
      prisma.failedLoginAttempt.count({ where }),
    ]);

    res.json({
      data: attempts,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        pages: Math.ceil(total / parsedLimit),
      },
    });
  } catch (error) {
    console.error('Get failed logins error:', error);
    res.status(500).json({ error: 'Failed to get failed login attempts' });
  }
};

const clearFailedLoginAttempt = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const { id } = req.params;

    const attempt = await prisma.failedLoginAttempt.findUnique({
      where: { id },
    });

    if (!attempt) {
      return res.status(404).json({ error: 'Failed login attempt not found' });
    }

    await prisma.failedLoginAttempt.delete({
      where: { id },
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'CLEAR_FAILED_LOGIN_ATTEMPT',
      entityType: 'security',
      entityId: id,
      details: {
        email: attempt.email,
        ip: attempt.ip,
        timestamp: attempt.timestamp,
      },
      ipAddress: getRequestIp(req),
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Clear failed login attempt error:', error);
    res.status(500).json({ error: 'Failed to clear failed login attempt' });
  }
};

const clearFailedLogins = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const { email, from, to } = req.query;
    const where = buildFailedLoginWhere({ email, from, to });

    const result = await prisma.failedLoginAttempt.deleteMany({ where });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'CLEAR_FAILED_LOGIN_ATTEMPTS',
      entityType: 'security',
      details: {
        email: email || null,
        from: from || null,
        to: to || null,
        clearedCount: result.count,
      },
      ipAddress: getRequestIp(req),
    });

    res.json({ success: true, count: result.count });
  } catch (error) {
    console.error('Clear failed logins error:', error);
    res.status(500).json({ error: 'Failed to clear failed login attempts' });
  }
};

const getAnalytics = async (req, res) => {
  try {
    const { period = '30' } = req.query;
    const days = parseInt(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const [
      revenueByDay,
      ordersByStatus,
      ordersByPayment,
      topProducts,
      recentOrders,
      deliveredOrdersWithAddress
    ] = await Promise.all([
      prisma.order.groupBy({
        by: ['createdAt'],
        where: {
          createdAt: { gte: startDate },
          status: { in: ['confirmed', 'shipped', 'delivered'] }
        },
        _sum: { total: true },
        _count: true
      }),
      prisma.order.groupBy({
        by: ['status'],
        where: { createdAt: { gte: startDate } },
        _count: true
      }),
      prisma.order.groupBy({
        by: ['paymentMethod'],
        where: { createdAt: { gte: startDate } },
        _count: true,
        _sum: { total: true }
      }),
      prisma.orderItem.groupBy({
        by: ['productId'],
        where: {
          order: {
            createdAt: { gte: startDate },
            status: { in: ['confirmed', 'shipped', 'delivered'] }
          }
        },
        _sum: { quantity: true },
        _count: true,
        orderBy: { _sum: { quantity: 'desc' } },
        take: 10
      }),
      prisma.order.findMany({
        where: { createdAt: { gte: startDate } },
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: {
          user: { select: { firstName: true, lastName: true, email: true } },
          items: true
        }
      }),
      prisma.order.findMany({
        where: {
          createdAt: { gte: startDate },
          status: { in: ['confirmed', 'shipped', 'delivered'] },
          shippingAddress: {
            isNot: null,
          },
        },
        select: {
          total: true,
          shippingAddress: {
            select: {
              wilaya: true,
            },
          },
        },
      })
    ]);

    const revenueMap = {};
    revenueByDay.forEach(item => {
      const date = item.createdAt.toISOString().split('T')[0];
      if (!revenueMap[date]) {
        revenueMap[date] = { revenue: 0, orders: 0 };
      }
      revenueMap[date].revenue += item._sum.total || 0;
      revenueMap[date].orders += item._count;
    });

    const revenueData = Object.entries(revenueMap).map(([date, data]) => ({
      date,
      revenue: data.revenue,
      orders: data.orders
    })).sort((a, b) => a.date.localeCompare(b.date));

    const productIds = topProducts.map(p => p.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, images: true }
    });

    const productMap = {};
    products.forEach(p => {
      productMap[p.id] = p;
    });

    const topProductsData = topProducts.map(item => ({
      id: item.productId,
      name: getDisplayName(productMap[item.productId]?.name, 'Unknown'),
      image: productMap[item.productId]?.images?.[0] || '',
      quantitySold: item._sum?.quantity || 0,
      orders: item._count
    }));

    const wilayaMap = new Map();
    deliveredOrdersWithAddress.forEach((order) => {
      const wilaya = order.shippingAddress?.wilaya?.trim();

      if (!wilaya) {
        return;
      }

      const existing = wilayaMap.get(wilaya) || {
        wilaya,
        orders: 0,
        revenue: 0,
      };

      existing.orders += 1;
      existing.revenue += order.total || 0;
      wilayaMap.set(wilaya, existing);
    });

    const topWilayas = Array.from(wilayaMap.values())
      .sort((left, right) => {
        if (right.orders !== left.orders) {
          return right.orders - left.orders;
        }

        return right.revenue - left.revenue;
      })
      .slice(0, 6);

    res.json({
      revenueData,
      ordersByStatus: ordersByStatus.map(s => ({ status: s.status, count: s._count })),
      ordersByPayment: ordersByPayment.map(p => ({
        method: p.paymentMethod,
        count: p._count,
        total: p._sum?.total || 0
      })),
      topProducts: topProductsData,
      topWilayas,
      recentOrders: recentOrders.map(o => ({
        id: o.id,
        orderNumber: o.orderNumber,
        total: o.total,
        status: o.status,
        paymentMethod: o.paymentMethod,
        createdAt: o.createdAt,
        customer: o.user ? `${o.user.firstName} ${o.user.lastName}` : 'Guest'
      }))
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ error: 'Failed to get analytics' });
  }
};

const getNotifications = async (req, res) => {
  try {
    const currentUserId = req.user?.userId;
    const currentUserRole = req.user?.role;
    const roleLinks = notificationHrefByRole[currentUserRole] || notificationHrefByRole.admin;

    const [recentOrders, lowStockProducts, productUpdates] = await Promise.all([
      prisma.order.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: {
          shippingAddress: {
            select: {
              fullName: true,
              wilaya: true,
            },
          },
        },
      }),
      prisma.product.findMany({
        where: {
          isActive: true,
          stock: {
            lt: 5,
          },
        },
        orderBy: [{ stock: 'asc' }, { updatedAt: 'desc' }],
        take: 6,
        select: {
          id: true,
          name: true,
          stock: true,
          updatedAt: true,
        },
      }),
      prisma.auditLog.findMany({
        where: {
          action: 'UPDATE_PRODUCT',
        },
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: {
          id: true,
          userEmail: true,
          entityId: true,
          details: true,
          createdAt: true,
        },
      }),
    ]);

    const notifications = [
      ...recentOrders.map((order) => ({
        key: `order:${order.id}`,
        type: 'new_order',
        title: `New order ${order.orderNumber}`,
        description: `${order.shippingAddress?.fullName || 'Customer'} placed an order for ${order.total.toLocaleString()} DA.`,
        href: roleLinks.order,
        createdAt: order.createdAt,
        meta: {
          orderId: order.id,
          total: order.total,
          wilaya: order.shippingAddress?.wilaya || null,
        },
      })),
      ...lowStockProducts.map((product) => {
        const productName =
          typeof product.name === 'object'
            ? product.name.en || product.name.fr || product.name.ar || 'Product'
            : product.name || 'Product';

        return {
          key: `low-stock:${product.id}`,
          type: 'low_stock',
          title: `${productName} is running low`,
          description:
            product.stock === 0
              ? 'This product is now out of stock.'
              : `Only ${product.stock} item${product.stock === 1 ? '' : 's'} left in stock.`,
          href: roleLinks.lowStock,
          createdAt: product.updatedAt,
          meta: {
            productId: product.id,
            stock: product.stock,
          },
        };
      }),
      ...productUpdates.map((entry) => ({
        key: `product-update:${entry.id}`,
        type: 'product_update',
        title: 'Product updated',
        description: `${entry.userEmail || 'A manager'} updated product ${entry.details?.slug || entry.entityId}.`,
        href: roleLinks.productUpdate,
        createdAt: entry.createdAt,
        meta: {
          productId: entry.entityId,
          changedFields: entry.details?.changedFields || [],
        },
      })),
    ]
      .sort(notificationDateSorter)
      .slice(0, 12);

    const reads = await prisma.notificationRead.findMany({
      where: {
        userId: currentUserId,
        notificationKey: {
          in: notifications.map((item) => item.key),
        },
      },
      select: {
        notificationKey: true,
        readAt: true,
      },
    });

    const readLookup = new Map(reads.map((item) => [item.notificationKey, item.readAt]));

    res.json({
      data: notifications.map((notification) => ({
        ...notification,
        read: readLookup.has(notification.key),
        readAt: readLookup.get(notification.key) || null,
      })),
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: 'Failed to get notifications' });
  }
};

const markNotificationsRead = async (req, res) => {
  try {
    const currentUserId = req.user?.userId;
    const keys = Array.isArray(req.body?.keys)
      ? req.body.keys.filter(Boolean)
      : req.body?.key
        ? [req.body.key]
        : [];

    if (!keys.length) {
      return res.status(400).json({ error: 'At least one notification key is required' });
    }

    await Promise.all(
      keys.map((notificationKey) =>
        prisma.notificationRead.upsert({
          where: {
            userId_notificationKey: {
              userId: currentUserId,
              notificationKey,
            },
          },
          update: {
            readAt: new Date(),
          },
          create: {
            userId: currentUserId,
            notificationKey,
            readAt: new Date(),
          },
        })
      )
    );

    res.json({ success: true, count: keys.length });
  } catch (error) {
    console.error('Mark notifications read error:', error);
    res.status(500).json({ error: 'Failed to mark notifications as read' });
  }
};

module.exports = {
  getStats,
  getSettings,
  updateSettings,
  getDeliverySettings,
  updateDeliverySettings,
  getDeliveryZones,
  updateDeliveryZone,
  getFeatureFlags,
  updateFeatureFlagSetting,
  getAuditLogs,
  getActiveSessions,
  revokeSession,
  getFailedLogins,
  clearFailedLoginAttempt,
  clearFailedLogins,
  getAnalytics,
  getNotifications,
  markNotificationsRead,
};
