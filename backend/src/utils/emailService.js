const nodemailer = require('nodemailer');
const { Resend } = require('resend');

const resolveFrontendUrl = () => process.env.FRONTEND_URL || 'http://localhost:3001';

const resolveFromAddress = () =>
  process.env.RESEND_FROM ||
  process.env.EMAIL_FROM ||
  process.env.SMTP_USER ||
  'no-reply@evestore.local';

const hasResendConfig = () =>
  Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM);

const hasSmtpConfig = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASS);

const createSmtpTransport = () => {
  if (hasSmtpConfig()) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: String(process.env.SMTP_SECURE || 'false') === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  return null;
};

const smtpTransport = createSmtpTransport();
const resendClient = hasResendConfig() ? new Resend(process.env.RESEND_API_KEY) : null;

const sendViaResend = async ({ to, subject, text, html }) => {
  const response = await resendClient.emails.send({
    from: resolveFromAddress(),
    to: Array.isArray(to) ? to : [to],
    subject,
    text,
    html: html || undefined,
  });

  if (response.error) {
    throw new Error(response.error.message || 'Failed to send email with Resend');
  }

  return response;
};

const sendViaSmtp = async ({ to, subject, text, html }) => {
  if (!smtpTransport) {
    throw new Error('SMTP transport is not configured');
  }

  return smtpTransport.sendMail({
    from: resolveFromAddress(),
    to,
    subject,
    text,
    html,
  });
};

const sendViaMock = async ({ to, subject, text, html }) => {
  console.log('[Mock email delivery]');
  console.log(JSON.stringify({ to, subject, text, html }, null, 2));
  return {
    mock: true,
    to,
    subject,
  };
};

const sendEmail = async ({ to, subject, text, html }) => {
  if (hasResendConfig()) {
    return sendViaResend({ to, subject, text, html });
  }

  if (hasSmtpConfig()) {
    return sendViaSmtp({ to, subject, text, html });
  }

  return sendViaMock({ to, subject, text, html });
};

const buildVerificationUrl = (token) =>
  `${resolveFrontendUrl()}/verify-email?token=${encodeURIComponent(token)}`;

const buildResetPasswordUrl = (token) =>
  `${resolveFrontendUrl()}/reset-password?token=${encodeURIComponent(token)}`;

module.exports = {
  sendEmail,
  buildVerificationUrl,
  buildResetPasswordUrl,
  resolveFrontendUrl,
  hasResendConfig,
  hasSmtpConfig,
};
