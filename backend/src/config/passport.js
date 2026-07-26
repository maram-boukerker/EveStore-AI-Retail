const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const passport = require('passport');
const { PrismaClient } = require('@prisma/client');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const config = require('./index');
const { logAudit } = require('../utils/auditLogger');

const prisma = new PrismaClient();

const isGoogleConfigured = () =>
  Boolean(config.google.clientId && config.google.clientSecret && config.google.callbackUrl);

if (isGoogleConfigured()) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: config.google.clientId,
        clientSecret: config.google.clientSecret,
        callbackURL: config.google.callbackUrl,
        scope: ['profile', 'email'],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value?.toLowerCase();

          if (!email) {
            return done(new Error('Google account did not provide an email address.'));
          }

          const googleId = profile.id;
          const firstName = profile.name?.givenName || profile.displayName?.split(' ')[0] || 'Google';
          const lastName =
            profile.name?.familyName ||
            profile.displayName?.split(' ').slice(1).join(' ') ||
            'User';
          const avatar = profile.photos?.[0]?.value || null;

          let user = await prisma.user.findFirst({
            where: {
              OR: [{ googleId }, { email }],
            },
          });

          if (!user) {
            const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);

            user = await prisma.user.create({
              data: {
                email,
                googleId,
                passwordHash,
                firstName,
                lastName,
                avatar,
                isEmailVerified: true,
              },
            });

            await logAudit({
              userId: user.id,
              userEmail: user.email,
              action: 'CREATE_USER',
              entityType: 'user',
              entityId: user.id,
              details: {
                role: user.role,
                source: 'google-oauth',
              },
            });
          } else {
            user = await prisma.user.update({
              where: { id: user.id },
              data: {
                googleId: user.googleId || googleId,
                avatar: user.avatar || avatar,
                isEmailVerified: true,
              },
            });
          }

          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );
}

module.exports = {
  passport,
  isGoogleConfigured,
};
