const { PrismaClient } = require('@prisma/client');
const { logAudit, getRequestIp, resolveAuditActor } = require('../utils/auditLogger');

const prisma = new PrismaClient();
const VALID_ROLES = ['customer', 'admin', 'ar_3d_developer', 'catalogue_manager', 'finance_manager', 'marketing_manager', 'delivery_manager'];

const currentUserProfileSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  avatar: true,
  role: true,
  isEmailVerified: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  addresses: {
    orderBy: { createdAt: 'desc' },
  },
  measurements: true,
  stylePreferences: true,
};

const normalizeNameValue = (value) => {
  if (value === null || value === undefined) {
    return undefined;
  }

  const normalized = String(value).trim();
  return normalized || undefined;
};

const getCurrentUserProfileById = (userId) =>
  prisma.user.findUnique({
    where: { id: userId },
    select: currentUserProfileSelect,
  });

const getUsers = async (req, res) => {
  try {
    const { role, search, page = 1, limit = 50 } = req.query;
    
    const where = {};
    
    if (role) {
      where.role = role;
    }
    
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
      ];
    }
    
    const users = await prisma.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    
    const total = await prisma.user.count({ where });
    
    res.json({
      data: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to get users' });
  }
};

const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
        avatar: true,
        createdAt: true,
      },
    });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, isActive, firstName, lastName, phone } = req.body;
    const actor = await resolveAuditActor(req);

    if (role && !VALID_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    
    const existingUser = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
      },
    });

    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        ...(role && { role }),
        ...(typeof isActive === 'boolean' && { isActive }),
        ...(firstName && { firstName }),
        ...(lastName && { lastName }),
        ...(phone !== undefined && { phone }),
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
      },
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'UPDATE_USER',
      entityType: 'user',
      entityId: user.id,
      details: {
        targetEmail: user.email,
        changedFields: Object.keys(req.body || {}),
        before: {
          firstName: existingUser.firstName,
          lastName: existingUser.lastName,
          phone: existingUser.phone,
          role: existingUser.role,
          isActive: existingUser.isActive,
        },
        after: {
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          role: user.role,
          isActive: user.isActive,
        },
      },
      ipAddress: getRequestIp(req),
    });
    
    res.json(user);
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const actor = await resolveAuditActor(req);

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    await prisma.user.delete({
      where: { id },
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'DELETE_USER',
      entityType: 'user',
      entityId: user.id,
      details: {
        targetEmail: user.email,
        targetName: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        targetRole: user.role,
      },
      ipAddress: getRequestIp(req),
    });
    
    res.json({ success: true });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
};

const getUsersByRole = async (req, res) => {
  try {
    const { role } = req.params;
    const { page = 1, limit = 50 } = req.query;
    
    const users = await prisma.user.findMany({
      where: { role },
      skip: (page - 1) * limit,
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
    
    const total = await prisma.user.count({ where: { role } });
    
    res.json({
      data: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get users by role error:', error);
    res.status(500).json({ error: 'Failed to get users by role' });
  }
};

const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const actor = await resolveAuditActor(req);

    if (!role || !VALID_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    
    const existingUser = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        role: true,
      },
    });

    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = await prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
      },
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'UPDATE_USER_ROLE',
      entityType: 'user',
      entityId: user.id,
      details: {
        targetEmail: user.email,
        previousRole: existingUser.role,
        nextRole: user.role,
      },
      ipAddress: getRequestIp(req),
    });
    
    res.json(user);
  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({ error: 'Failed to update user role' });
  }
};

const getMyProfile = async (req, res) => {
  try {
    const currentUserId = req.user?.userId;

    const user = await getCurrentUserProfileById(currentUserId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get my profile error:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
};

const updateMyProfile = async (req, res) => {
  try {
    const currentUserId = req.user?.userId;
    const { email, firstName, lastName, phone, avatar } = req.body;
    const actor = await resolveAuditActor(req);

    const existingUser = await prisma.user.findUnique({
      where: { id: currentUserId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatar: true,
      },
    });

    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const nextEmail = email ? String(email).trim().toLowerCase() : undefined;

    await prisma.user.update({
      where: { id: currentUserId },
      data: {
        ...(nextEmail && { email: nextEmail }),
        ...(firstName !== undefined && { firstName: normalizeNameValue(firstName) || existingUser.firstName }),
        ...(lastName !== undefined && { lastName: normalizeNameValue(lastName) || existingUser.lastName }),
        ...(phone !== undefined && { phone: phone ? String(phone).trim() : null }),
        ...(avatar !== undefined && { avatar: avatar ? String(avatar) : null }),
      },
    });

    const user = await getCurrentUserProfileById(currentUserId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'UPDATE_USER_PROFILE',
      entityType: 'user',
      entityId: user.id,
      details: {
        targetEmail: user.email,
        changedFields: Object.keys(req.body || {}),
      },
      ipAddress: getRequestIp(req),
    });

    res.json(user);
  } catch (error) {
    console.error('Update my profile error:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Email already in use' });
    }
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

const updateMyMeasurements = async (req, res) => {
  try {
    const currentUserId = req.user?.userId;
    const { height, bust, waist, hips } = req.body || {};
    const actor = await resolveAuditActor(req);

    const existingUser = await getCurrentUserProfileById(currentUserId);

    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    await prisma.userMeasurements.upsert({
      where: { userId: currentUserId },
      update: {
        height: height !== undefined ? String(height).trim() || null : existingUser.measurements?.height || null,
        bust: bust !== undefined ? String(bust).trim() || null : existingUser.measurements?.bust || null,
        waist: waist !== undefined ? String(waist).trim() || null : existingUser.measurements?.waist || null,
        hips: hips !== undefined ? String(hips).trim() || null : existingUser.measurements?.hips || null,
      },
      create: {
        userId: currentUserId,
        height: height !== undefined ? String(height).trim() || null : null,
        bust: bust !== undefined ? String(bust).trim() || null : null,
        waist: waist !== undefined ? String(waist).trim() || null : null,
        hips: hips !== undefined ? String(hips).trim() || null : null,
      },
    });

    const user = await getCurrentUserProfileById(currentUserId);

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'UPDATE_USER_MEASUREMENTS',
      entityType: 'user',
      entityId: currentUserId,
      details: {
        changedFields: Object.keys(req.body || {}),
      },
      ipAddress: getRequestIp(req),
    });

    res.json(user);
  } catch (error) {
    console.error('Update my measurements error:', error);
    res.status(500).json({ error: 'Failed to update measurements' });
  }
};

const normalizePreferenceArray = (values) => {
  if (!Array.isArray(values)) {
    return [];
  }

  return values
    .map((value) => String(value || '').trim())
    .filter(Boolean);
};

const updateMyStylePreferences = async (req, res) => {
  try {
    const currentUserId = req.user?.userId;
    const actor = await resolveAuditActor(req);
    const { colors, styles, occasions } = req.body || {};

    const existingUser = await getCurrentUserProfileById(currentUserId);

    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    await prisma.userStylePreferences.upsert({
      where: { userId: currentUserId },
      update: {
        colors: colors !== undefined ? normalizePreferenceArray(colors) : existingUser.stylePreferences?.colors || [],
        styles: styles !== undefined ? normalizePreferenceArray(styles) : existingUser.stylePreferences?.styles || [],
        occasions:
          occasions !== undefined
            ? normalizePreferenceArray(occasions)
            : existingUser.stylePreferences?.occasions || [],
      },
      create: {
        userId: currentUserId,
        colors: normalizePreferenceArray(colors),
        styles: normalizePreferenceArray(styles),
        occasions: normalizePreferenceArray(occasions),
      },
    });

    const user = await getCurrentUserProfileById(currentUserId);

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: 'UPDATE_USER_STYLE_PREFERENCES',
      entityType: 'user',
      entityId: currentUserId,
      details: {
        changedFields: Object.keys(req.body || {}),
      },
      ipAddress: getRequestIp(req),
    });

    res.json(user);
  } catch (error) {
    console.error('Update my style preferences error:', error);
    res.status(500).json({ error: 'Failed to update style preferences' });
  }
};

module.exports = {
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  getUsersByRole,
  updateUserRole,
  getMyProfile,
  updateMyProfile,
  updateMyMeasurements,
  updateMyStylePreferences,
};
