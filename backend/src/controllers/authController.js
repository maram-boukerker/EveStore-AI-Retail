const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwtHelper');
const { logAudit, getRequestIp } = require('../utils/auditLogger');
const {
  sendEmail,
  buildVerificationUrl,
  buildResetPasswordUrl,
} = require('../utils/emailService');
const notificationService = require('../services/notificationService');
const NT = require('../constants/notificationTypes');

const prisma = new PrismaClient();
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3001';
const REFRESH_TOKEN_NOT_FOUND_ERROR_CODE = 'P2025';
const LOGIN_LOCKOUT_ATTEMPT_LIMIT = 5;
const LOGIN_LOCKOUT_WINDOW_MS = 10 * 60 * 1000;

const generateEmailToken = () => crypto.randomBytes(32).toString('hex');
const getRequestUserAgent = (req) => req.get('user-agent') || null;

const getLoginLockoutWindowStart = () =>
  new Date(Date.now() - LOGIN_LOCKOUT_WINDOW_MS);

const getRecentFailedLoginAttemptCount = async (email) =>
  prisma.failedLoginAttempt.count({
    where: {
      email,
      timestamp: {
        gte: getLoginLockoutWindowStart(),
      },
    },
  });

const recordFailedLoginAttempt = async (email, req) => {
  try {
    await prisma.failedLoginAttempt.create({
      data: {
        email,
        ip: getRequestIp(req),
      },
    });
  } catch (error) {
    console.error('Failed to record failed login attempt:', error);
  }
};

const clearFailedLoginAttempts = async (email) => {
  try {
    await prisma.failedLoginAttempt.deleteMany({
      where: { email },
    });
  } catch (error) {
    console.error('Failed to clear failed login attempts:', error);
  }
};

const buildRefreshTokenRecord = ({ userId, token, req, fallback = null }) => ({
  userId,
  token,
  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  userAgent: getRequestUserAgent(req) || fallback?.userAgent || null,
  ipAddress: getRequestIp(req) || fallback?.ipAddress || null,
  lastUsedAt: new Date(),
});

const serializeAuthenticatedUser = (user) => ({
  id: user.id,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
  phone: user.phone,
  role: user.role,
  avatar: user.avatar,
  isEmailVerified: user.isEmailVerified,
  isActive: user.isActive,
  addresses: user.addresses || [],
  measurements: user.measurements || null,
  stylePreferences: user.stylePreferences || null,
});

const sendVerificationEmail = async (user) => {
  if (!user?.verificationToken) {
    return;
  }

  const verificationUrl = buildVerificationUrl(user.verificationToken);

  await sendEmail({
    to: user.email,
    subject: 'Verify your EveStore account',
    text: `Welcome to EveStore. Verify your email by opening this link: ${verificationUrl}`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #2d1a1a;">
        <h2 style="color: #6f0f1d;">Verify your EveStore account</h2>
        <p>Hello ${user.firstName},</p>
        <p>Thanks for creating your account. Please verify your email to activate sign in.</p>
        <p>
          <a href="${verificationUrl}" style="display:inline-block;padding:12px 18px;background:#6f0f1d;color:#ffffff;text-decoration:none;border-radius:8px;">
            Verify Email
          </a>
        </p>
        <p>If the button does not work, copy and paste this link into your browser:</p>
        <p>${verificationUrl}</p>
      </div>
    `,
  });
};

const sendPasswordResetEmail = async (user) => {
  if (!user?.resetToken) {
    return;
  }

  const resetUrl = buildResetPasswordUrl(user.resetToken);

  await sendEmail({
    to: user.email,
    subject: 'Reset your EveStore password',
    text: `We received a request to reset your password. Open this link to choose a new password: ${resetUrl}`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #2d1a1a;">
        <h2 style="color: #6f0f1d;">Reset your EveStore password</h2>
        <p>Hello ${user.firstName},</p>
        <p>Use the button below to reset your password. This link will expire in one hour.</p>
        <p>
          <a href="${resetUrl}" style="display:inline-block;padding:12px 18px;background:#6f0f1d;color:#ffffff;text-decoration:none;border-radius:8px;">
            Reset Password
          </a>
        </p>
        <p>If the button does not work, copy and paste this link into your browser:</p>
        <p>${resetUrl}</p>
      </div>
    `,
  });
};

const buildOAuthRedirect = ({ accessToken, refreshToken, error }) => {
  const url = new URL('/oauth/callback', FRONTEND_URL);

  if (accessToken) {
    url.searchParams.set('accessToken', accessToken);
  }

  if (refreshToken) {
    url.searchParams.set('refreshToken', refreshToken);
  }

  if (error) {
    url.searchParams.set('error', error);
  }

  return url.toString();
};

const register = async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: 'Email, password, firstName, and lastName are required' });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = generateEmailToken();
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        firstName,
        lastName,
        phone: phone || null,
        isEmailVerified: false,
        verificationToken,
        verificationTokenExpires,
      },
    });

    await notificationService.notifyRole(
      'admin',
      NT.USER_REGISTERED,
      'New registration',
      `${user.firstName} ${user.lastName} (${user.email}) registered.`,
      {
        userId: user.id,
        email: user.email,
        href: '/admin/users',
      }
    );

    await sendVerificationEmail(user);

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'CREATE_USER',
      entityType: 'user',
      entityId: user.id,
      details: {
        role: user.role,
        source: 'register',
        isEmailVerified: user.isEmailVerified,
      },
      ipAddress: getRequestIp(req),
    });

    res.status(201).json({
      message: 'Account created. Please verify your email before signing in.',
      requiresEmailVerification: true,
      email: user.email,
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!normalizedEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const recentFailedAttempts = await getRecentFailedLoginAttemptCount(normalizedEmail);
    if (recentFailedAttempts >= LOGIN_LOCKOUT_ATTEMPT_LIMIT) {
      return res.status(429).json({
        error: 'Too many failed login attempts. Please wait 10 minutes and try again.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        addresses: true,
        measurements: true,
        stylePreferences: true,
      },
    });

    if (!user) {
      await recordFailedLoginAttempt(normalizedEmail, req);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);

    if (!isValidPassword) {
      await recordFailedLoginAttempt(normalizedEmail, req);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ error: 'Account is deactivated. Please contact support.' });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        error: 'Please verify your email before signing in.',
        requiresEmailVerification: true,
        email: user.email,
      });
    }

    const accessToken = generateAccessToken(user.id, user.role);
    const refreshToken = generateRefreshToken(user.id);

    await prisma.refreshToken.deleteMany({
      where: { userId: user.id },
    });

    await prisma.refreshToken.create({
      data: buildRefreshTokenRecord({
        userId: user.id,
        token: refreshToken,
        req,
      }),
    });

    await clearFailedLoginAttempts(normalizedEmail);

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'LOGIN',
      entityType: 'auth',
      entityId: user.id,
      details: {
        role: user.role,
      },
      ipAddress: getRequestIp(req),
    });

    res.json({
      user: serializeAuthenticatedUser(user),
      accessToken,
      refreshToken,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const completeGoogleLogin = async (req, res) => {
  try {
    const user = req.oauthUser;

    if (!user) {
      return res.redirect(buildOAuthRedirect({ error: 'Google sign-in failed.' }));
    }

    if (user.isActive === false) {
      return res.redirect(buildOAuthRedirect({ error: 'Account is deactivated. Please contact support.' }));
    }

    const accessToken = generateAccessToken(user.id, user.role);
    const refreshToken = generateRefreshToken(user.id);

    await prisma.refreshToken.deleteMany({
      where: { userId: user.id },
    });

    await prisma.refreshToken.create({
      data: buildRefreshTokenRecord({
        userId: user.id,
        token: refreshToken,
        req,
      }),
    });

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'LOGIN',
      entityType: 'auth',
      entityId: user.id,
      details: {
        role: user.role,
        source: 'google-oauth',
      },
      ipAddress: getRequestIp(req),
    });

    return res.redirect(buildOAuthRedirect({ accessToken, refreshToken }));
  } catch (error) {
    console.error('Google login completion error:', error);
    return res.redirect(buildOAuthRedirect({ error: 'Unable to complete Google sign-in.' }));
  }
};

const refreshToken = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Refresh token is required' });
    }

    const storedToken = await prisma.refreshToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!storedToken || storedToken.expiresAt < new Date()) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    const decoded = verifyRefreshToken(token);
    if (!decoded || decoded.userId !== storedToken.userId) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const user = await prisma.user.findUnique({
      where: { id: storedToken.userId },
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    const accessToken = generateAccessToken(user.id, user.role);
    const newRefreshToken = generateRefreshToken(user.id);

    try {
      await prisma.refreshToken.delete({
        where: { id: storedToken.id },
      });
    } catch (deleteError) {
      if (deleteError?.code === REFRESH_TOKEN_NOT_FOUND_ERROR_CODE) {
        console.warn('Refresh token was already removed before rotation:', storedToken.id);
      } else {
        throw deleteError;
      }
    }

    await prisma.refreshToken.create({
      data: buildRefreshTokenRecord({
        userId: user.id,
        token: newRefreshToken,
        req,
        fallback: storedToken,
      }),
    });

    res.json({
      accessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const logout = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;
    let auditUserId = req.user?.userId || null;
    let auditUserEmail = req.user?.email || null;

    if (token) {
      const storedToken = await prisma.refreshToken.findUnique({
        where: { token },
        include: {
          user: {
            select: {
              id: true,
              email: true,
            },
          },
        },
      });

      if (storedToken?.user) {
        if (!auditUserId) {
          auditUserId = storedToken.user.id;
        }

        if (!auditUserEmail) {
          auditUserEmail = storedToken.user.email;
        }
      }

      await prisma.refreshToken.deleteMany({
        where: { token },
      });
    }

    await logAudit({
      userId: auditUserId,
      userEmail: auditUserEmail,
      action: 'LOGOUT',
      entityType: 'auth',
      entityId: auditUserId,
      details: {
        source: token ? 'refresh-token' : 'session',
      },
      ipAddress: getRequestIp(req),
    });

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getMe = async (req, res) => {
  try {
    const userId = req.user.userId;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        addresses: true,
        measurements: true,
        stylePreferences: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(serializeAuthenticatedUser(user));
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateMe = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { firstName, lastName, phone, avatar } = req.body;

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(firstName && { firstName }),
        ...(lastName && { lastName }),
        ...(phone && { phone }),
        ...(avatar && { avatar }),
      },
    });

    res.json({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      avatar: user.avatar,
      isEmailVerified: user.isEmailVerified,
    });
  } catch (error) {
    console.error('Update me error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const requestPasswordReset = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      return res.json({ message: 'If an account exists for this email, a reset link has been sent.' });
    }

    const resetToken = `reset_${generateEmailToken()}`;
    const resetExpires = new Date(Date.now() + 1 * 60 * 60 * 1000);

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpires: resetExpires },
    });

    await sendPasswordResetEmail(updatedUser);

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'REQUEST_PASSWORD_RESET',
      entityType: 'auth',
      entityId: user.id,
      details: {
        source: 'forgot-password',
      },
      ipAddress: getRequestIp(req),
    });

    res.json({ message: 'If an account exists for this email, a reset link has been sent.' });
  } catch (error) {
    console.error('Password reset request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const verifyEmail = async (req, res) => {
  try {
    const token = req.body?.token || req.query?.token;

    if (!token) {
      return res.status(400).json({ error: 'Verification token is required' });
    }

    const user = await prisma.user.findFirst({
      where: {
        verificationToken: token,
        verificationTokenExpires: { gt: new Date() },
      },
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired verification token' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        verificationToken: null,
        verificationTokenExpires: null,
      },
    });

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'VERIFY_EMAIL',
      entityType: 'auth',
      entityId: user.id,
      details: {
        source: 'email-link',
      },
      ipAddress: getRequestIp(req),
    });

    res.json({ message: 'Email verified successfully. You can now sign in.' });
  } catch (error) {
    console.error('Verify email error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const resendVerificationEmail = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      return res.json({ message: 'If an account exists for this email, a verification link has been sent.' });
    }

    if (user.isEmailVerified) {
      return res.json({ message: 'This email is already verified.' });
    }

    const verificationToken = generateEmailToken();
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        verificationToken,
        verificationTokenExpires,
      },
    });

    await sendVerificationEmail(updatedUser);

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'RESEND_VERIFICATION_EMAIL',
      entityType: 'auth',
      entityId: user.id,
      details: {
        source: 'manual-request',
      },
      ipAddress: getRequestIp(req),
    });

    res.json({ message: 'Verification email sent. Please check your inbox.' });
  } catch (error) {
    console.error('Resend verification email error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, newPassword, password } = req.body;
    const resolvedPassword = newPassword || password;

    if (!token || !resolvedPassword) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }

    if (String(resolvedPassword).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const user = await prisma.user.findFirst({
      where: {
        resetToken: token,
        resetTokenExpires: { gt: new Date() },
      },
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    const passwordHash = await bcrypt.hash(resolvedPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpires: null,
      },
    });

    await prisma.refreshToken.deleteMany({
      where: { userId: user.id },
    });

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'RESET_PASSWORD',
      entityType: 'auth',
      entityId: user.id,
      details: {
        source: 'email-link',
      },
      ipAddress: getRequestIp(req),
    });

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  register,
  login,
  completeGoogleLogin,
  refreshToken,
  logout,
  getMe,
  updateMe,
  verifyEmail,
  resendVerificationEmail,
  requestPasswordReset,
  resetPassword,
};
