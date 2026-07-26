const notificationService = require('./notificationService');

const CHANNEL = {
  TRANSACTIONAL: 'transactional',
  MARKETING: 'marketing',
  ACCOUNT: 'account',
};

/**
 * Sends email only if the user's notification preferences allow the channel.
 * If userId is null (guest), still runs sendFn (no preference row).
 */
const maybeSendEmail = async (userId, channel, sendFn) => {
  if (typeof sendFn !== 'function') {
    return;
  }

  if (!userId) {
    try {
      await sendFn();
    } catch (error) {
      console.error('Notification email failed (guest):', error);
    }
    return;
  }

  const pref = await notificationService.getOrCreatePreferences(userId);
  const allow =
    channel === CHANNEL.MARKETING
      ? pref.emailMarketing
      : channel === CHANNEL.ACCOUNT
        ? pref.emailAccount
        : pref.emailTransactional;

  if (!allow) {
    return;
  }

  try {
    await sendFn();
  } catch (error) {
    console.error('Notification email failed:', error);
  }
};

module.exports = {
  CHANNEL,
  maybeSendEmail,
};
