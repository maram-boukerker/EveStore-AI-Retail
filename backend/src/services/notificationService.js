const { PrismaClient } = require('@prisma/client');
const { publishToUser } = require('../realtime/sseHub');

const prisma = new PrismaClient();

const generateKey = (type, data = {}) => {
  const dataHash = JSON.stringify(data).slice(0, 80);
  return `${type}:${dataHash}:${Date.now()}`;
};

const toClientDto = (recipient, notification) => ({
  id: recipient.id,
  notificationId: notification.id,
  key: notification.key,
  type: notification.type,
  title: notification.title,
  message: notification.message,
  description: notification.message,
  data: notification.data,
  read: recipient.read,
  createdAt: notification.createdAt,
});

const publishDtoToRecipients = (recipients, notification) => {
  for (const r of recipients) {
    publishToUser(r.userId, toClientDto(r, notification));
  }
};

/**
 * Create one Notification and per-user recipients; optional SSE push.
 * @param {object} opts
 * @param {string} opts.type
 * @param {string} opts.title
 * @param {string} opts.message
 * @param {object} [opts.data]
 * @param {string[]} opts.recipientUserIds
 * @param {string} [opts.key] stable key for dedupe (must be unique if passed)
 * @param {boolean} [opts.pushSse=true]
 */
const dispatchNotification = async ({
  type,
  title,
  message,
  data,
  recipientUserIds,
  key: explicitKey,
  pushSse = true,
}) => {
  const uniqueIds = [...new Set((recipientUserIds || []).filter(Boolean))];
  if (!uniqueIds.length) {
    return null;
  }

  const key = explicitKey || generateKey(type, data || {});

  const notification = await prisma.notification.create({
    data: {
      key,
      userId: null,
      role: null,
      type,
      title,
      message,
      data: data || {},
      read: false,
      recipients: {
        create: uniqueIds.map((userId) => ({ userId, read: false })),
      },
    },
    include: {
      recipients: true,
    },
  });

  if (pushSse) {
    publishDtoToRecipients(notification.recipients, notification);
  }

  return notification;
};

const resolveUserIdsForRole = async (role) => {
  const users = await prisma.user.findMany({
    where: { role },
    select: { id: true },
  });
  return users.map((u) => u.id);
};

const notifyUser = async (userId, type, title, message, data, options = {}) => {
  if (!userId) {
    return null;
  }
  return dispatchNotification({
    type,
    title,
    message,
    data,
    recipientUserIds: [userId],
    key: options.key,
    pushSse: options.pushSse !== false,
  });
};

const notifyRole = async (role, type, title, message, data, options = {}) => {
  const ids = await resolveUserIdsForRole(role);
  if (!ids.length) {
    return null;
  }
  return dispatchNotification({
    type,
    title,
    message,
    data,
    recipientUserIds: ids,
    key: options.key,
    pushSse: options.pushSse !== false,
  });
};

/** Like notifyRole but omits one user (e.g. avoid self-notify for the actor). */
const notifyRoleExcluding = async (role, excludeUserId, type, title, message, data, options = {}) => {
  const ids = (await resolveUserIdsForRole(role)).filter((id) => id && id !== excludeUserId);
  if (!ids.length) {
    return null;
  }
  return dispatchNotification({
    type,
    title,
    message,
    data,
    recipientUserIds: ids,
    key: options.key,
    pushSse: options.pushSse !== false,
  });
};

/** Deliver to a specific user and all users with the given role (deduped). */
const notifyUserAndRole = async (userId, role, type, title, message, data, options = {}) => {
  const roleIds = await resolveUserIdsForRole(role);
  const recipientUserIds = [...new Set([userId, ...roleIds].filter(Boolean))];
  if (!recipientUserIds.length) {
    return null;
  }
  return dispatchNotification({
    type,
    title,
    message,
    data,
    recipientUserIds,
    key: options.key,
    pushSse: options.pushSse !== false,
  });
};

const buildRecipientWhere = (currentUserId, filters) => {
  const { type, read, startDate, endDate } = filters;
  const where = {
    userId: currentUserId,
  };

  if (read !== undefined) {
    where.read = read;
  }

  const notificationFilter = {};
  if (type) {
    notificationFilter.type = type;
  }
  if (startDate || endDate) {
    notificationFilter.createdAt = {};
    if (startDate) {
      notificationFilter.createdAt.gte = new Date(startDate);
    }
    if (endDate) {
      notificationFilter.createdAt.lte = new Date(endDate);
    }
  }

  if (Object.keys(notificationFilter).length) {
    where.notification = notificationFilter;
  }

  return where;
};

const getNotifications = async (currentUserId, filters = {}) => {
  const { page = 1, limit = 20 } = filters;
  const where = buildRecipientWhere(currentUserId, filters);

  const [recipients, total] = await Promise.all([
    prisma.notificationRecipient.findMany({
      where,
      include: { notification: true },
      orderBy: { notification: { createdAt: 'desc' } },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.notificationRecipient.count({ where }),
  ]);

  const notifications = recipients.map((r) => toClientDto(r, r.notification));

  return {
    notifications,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getUnreadCount = async (currentUserId) => {
  return prisma.notificationRecipient.count({
    where: {
      userId: currentUserId,
      read: false,
    },
  });
};

const markAsRead = async (recipientId, ownerUserId) => {
  const recipient = await prisma.notificationRecipient.findFirst({
    where: { id: recipientId, userId: ownerUserId },
    include: { notification: true },
  });

  if (!recipient) {
    const err = new Error('Notification not found');
    err.status = 404;
    err.isOperational = true;
    throw err;
  }

  const updated = await prisma.notificationRecipient.update({
    where: { id: recipientId },
    data: { read: true, readAt: new Date() },
    include: { notification: true },
  });

  return toClientDto(updated, updated.notification);
};

const markAllAsRead = async (currentUserId) => {
  return prisma.notificationRecipient.updateMany({
    where: { userId: currentUserId, read: false },
    data: { read: true, readAt: new Date() },
  });
};

const getOrCreatePreferences = async (userId) => {
  let pref = await prisma.notificationPreference.findUnique({
    where: { userId },
  });
  if (!pref) {
    pref = await prisma.notificationPreference.create({
      data: { userId },
    });
  }
  return pref;
};

const updatePreferences = async (userId, patch) => {
  await getOrCreatePreferences(userId);
  return prisma.notificationPreference.update({
    where: { userId },
    data: {
      ...(patch.emailTransactional !== undefined && { emailTransactional: patch.emailTransactional }),
      ...(patch.emailMarketing !== undefined && { emailMarketing: patch.emailMarketing }),
      ...(patch.emailAccount !== undefined && { emailAccount: patch.emailAccount }),
    },
  });
};

/** @deprecated use dispatchNotification */
const createNotification = async (payload) => {
  const { userId, role, type, title, message, data } = payload;
  if (userId && role) {
    return notifyUserAndRole(userId, role, type, title, message, data);
  }
  if (userId) {
    return notifyUser(userId, type, title, message, data);
  }
  if (role) {
    return notifyRole(role, type, title, message, data);
  }
  return null;
};

module.exports = {
  prisma,
  dispatchNotification,
  notifyUser,
  notifyRole,
  notifyRoleExcluding,
  notifyUserAndRole,
  notifyBoth: notifyUserAndRole,
  createNotification,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  getNotifications,
  getOrCreatePreferences,
  updatePreferences,
};
