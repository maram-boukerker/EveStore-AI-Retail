const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const config = require('../config');
const notificationService = require('../services/notificationService');
const { registerSseClient, unregisterSseClient } = require('../realtime/sseHub');

const prisma = new PrismaClient();

const getRequestUserId = (user) => user?.userId || user?.id;

const authenticateFromToken = async (token) => {
  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    const row = await prisma.user.findUnique({
      where: { id: decoded.userId || decoded.id },
      select: { id: true, email: true, role: true, firstName: true, lastName: true },
    });

    if (!row) {
      return null;
    }

    return { ...decoded, id: row.id, role: row.role };
  } catch (error) {
    console.error('[SSE] Token verification failed:', error.message);
    return null;
  }
};

const getNotifications = async (req, res, next) => {
  try {
    const currentUserId = getRequestUserId(req.user);
    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { type, read, startDate, endDate, page, limit } = req.query;

    const filters = {
      type,
      read: read !== undefined ? read === 'true' : undefined,
      startDate,
      endDate,
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 20,
    };

    const result = await notificationService.getNotifications(currentUserId, filters);

    res.json({
      data: result.notifications,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getUnreadCount = async (req, res, next) => {
  try {
    const currentUserId = getRequestUserId(req.user);
    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const count = await notificationService.getUnreadCount(currentUserId);

    res.json({ count });
  } catch (error) {
    next(error);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const currentUserId = getRequestUserId(req.user);
    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    const dto = await notificationService.markAsRead(id, currentUserId);

    res.json(dto);
  } catch (error) {
    if (error.status === 404) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    next(error);
  }
};

const markAllAsRead = async (req, res, next) => {
  try {
    const currentUserId = getRequestUserId(req.user);
    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const result = await notificationService.markAllAsRead(currentUserId);

    res.json({ success: true, count: result.count });
  } catch (error) {
    next(error);
  }
};

const getNotificationPreferences = async (req, res, next) => {
  try {
    const currentUserId = getRequestUserId(req.user);
    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const pref = await notificationService.getOrCreatePreferences(currentUserId);
    res.json({ data: pref });
  } catch (error) {
    next(error);
  }
};

const patchNotificationPreferences = async (req, res, next) => {
  try {
    const currentUserId = getRequestUserId(req.user);
    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { emailTransactional, emailMarketing, emailAccount } = req.body || {};
    const patch = {};
    if (emailTransactional !== undefined) patch.emailTransactional = Boolean(emailTransactional);
    if (emailMarketing !== undefined) patch.emailMarketing = Boolean(emailMarketing);
    if (emailAccount !== undefined) patch.emailAccount = Boolean(emailAccount);

    if (!Object.keys(patch).length) {
      return res.status(400).json({ error: 'No valid preference fields provided' });
    }

    const updated = await notificationService.updatePreferences(currentUserId, patch);
    res.json({ data: updated });
  } catch (error) {
    next(error);
  }
};

const getNotificationStream = async (req, res, next) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const user = await authenticateFromToken(token);

    if (!user) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    const currentUserId = user.id;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    registerSseClient(currentUserId, res);

    const sendEvent = (data) => {
      if (res.writableEnded) return;
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    const sendPing = () => {
      if (res.writableEnded) return;
      res.write(': ping\n\n');
    };

    const sendInitialData = async () => {
      try {
        const { notifications } = await notificationService.getNotifications(currentUserId, {
          page: 1,
          limit: 10,
        });

        sendEvent({
          type: 'initial',
          data: notifications,
        });
      } catch (err) {
        console.error('[SSE] Failed to send initial data:', err);
      }
    };

    sendInitialData();

    const pingInterval = setInterval(sendPing, 30000);

    const cleanup = () => {
      clearInterval(pingInterval);
      unregisterSseClient(currentUserId, res);
      if (!res.writableEnded) {
        res.end();
      }
    };

    req.on('close', cleanup);
    req.on('error', cleanup);
    res.on('close', cleanup);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  getNotificationPreferences,
  patchNotificationPreferences,
  getNotificationStream,
};
