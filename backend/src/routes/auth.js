const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { passport, isGoogleConfigured } = require('../config/passport');

const redirectOAuthError = (res, message) =>
  res.redirect(
    `${process.env.FRONTEND_URL || 'http://localhost:3001'}/oauth/callback?error=${encodeURIComponent(message)}`
  );

router.get('/google', (req, res, next) => {
  if (!isGoogleConfigured()) {
    return redirectOAuthError(res, 'Google sign-in is not configured yet.');
  }

  return passport.authenticate('google', {
    session: false,
    scope: ['profile', 'email'],
    prompt: 'select_account',
  })(req, res, next);
});

router.get('/google/callback', (req, res, next) => {
  if (!isGoogleConfigured()) {
    return redirectOAuthError(res, 'Google sign-in is not configured yet.');
  }

  return passport.authenticate('google', { session: false }, (error, user) => {
    if (error || !user) {
      return redirectOAuthError(res, error?.message || 'Google sign-in failed.');
    }

    req.oauthUser = user;
    return authController.completeGoogleLogin(req, res, next);
  })(req, res, next);
});

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/logout', optionalAuth, authController.logout);
router.post('/verify-email', authController.verifyEmail);
router.post('/resend-verification', authController.resendVerificationEmail);
router.get('/me', authenticate, authController.getMe);
router.patch('/me', authenticate, authController.updateMe);
router.post('/forgot-password', authController.requestPasswordReset);
router.post('/reset-password', authController.resetPassword);

module.exports = router;
