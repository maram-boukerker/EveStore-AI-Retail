const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const getRequestIp = (req) => {
  const forwardedFor = req?.headers?.['x-forwarded-for'];
  if (typeof forwardedFor === 'string' && forwardedFor.trim()) {
    return forwardedFor.split(',')[0].trim();
  }

  return req?.ip || null;
};

const resolveAuditActor = async (req) => {
  const userId = req?.user?.userId || null;
  const userEmailFromRequest = req?.user?.email || null;

  if (!userId) {
    return {
      userId: null,
      userEmail: userEmailFromRequest,
    };
  }

  if (userEmailFromRequest) {
    return {
      userId,
      userEmail: userEmailFromRequest,
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    return {
      userId,
      userEmail: user?.email || null,
    };
  } catch (error) {
    console.error('Failed to resolve audit actor:', error);
    return {
      userId,
      userEmail: null,
    };
  }
};

const logAudit = async ({
  userId = null,
  userEmail = null,
  action,
  entityType = null,
  entityId = null,
  details = null,
  ipAddress = null,
}) => {
  if (!action) {
    return;
  }

  try {
    await prisma.auditLog.create({
      data: {
        userId,
        userEmail,
        action,
        entityType,
        entityId,
        details,
        ipAddress,
      },
    });
  } catch (error) {
    console.error('Failed to create audit log:', error);
  }
};

module.exports = {
  logAudit,
  getRequestIp,
  resolveAuditActor,
};
