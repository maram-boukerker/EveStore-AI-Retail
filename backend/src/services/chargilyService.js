const axios = require('axios');
const crypto = require('crypto');
const config = require('../config');

const getBaseUrl = () =>
  config.chargily.mode === 'live'
    ? 'https://pay.chargily.net/api/v2'
    : 'https://pay.chargily.net/test/api/v2';

/**
 * Chargily Pay v2 expects Bearer <secret API key> for server-side checkout creation.
 * Public/test pk keys may exist separately; prefer CHARGILY_SECRET and fall back to CHARGILY_API_KEY for older setups.
 */
const getBearerToken = () => {
  const secret = String(config.chargily.secret || '').trim();
  const apiKey = String(config.chargily.apiKey || '').trim();
  return secret || apiKey || '';
};

/** Env names only — never log values */
const listMissingChargilyCredentialEnvNames = () => {
  const missing = [];
  if (!getBearerToken()) {
    missing.push('CHARGILY_SECRET', 'CHARGILY_API_KEY');
  }
  return missing;
};

const isChargilyConfigured = () => listMissingChargilyCredentialEnvNames().length === 0;

/**
 * Flatten metadata to string primitives — some providers reject nested JSON.
 */
const normalizeMetadata = (meta = {}) => {
  const out = {};
  Object.entries(meta || {}).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      out[key] = '';
      return;
    }
    out[key] = typeof value === 'object' ? JSON.stringify(value) : String(value);
  });
  return out;
};

const sanitizeChargilyAxiosError = (error) => {
  if (!error) {
    return { httpStatus: null, hint: 'unknown_error' };
  }

  if (!error.response) {
    return {
      httpStatus: null,
      hint: error.code === 'ECONNABORTED' ? 'timeout' : 'network_or_dns',
      message: error.message || 'Request failed',
    };
  }

  const httpStatus = error.response.status;
  const data = error.response.data;

  if (typeof data === 'string') {
    return {
      httpStatus,
      hint: 'provider_message',
      message: data.slice(0, 280),
    };
  }

  if (data && typeof data === 'object') {
    const message =
      data.message ||
      data.error ||
      data.detail ||
      (Array.isArray(data.errors) ? data.errors.map((e) => e?.message || e).join('; ') : null);

    return {
      httpStatus,
      hint: 'provider_json',
      message: typeof message === 'string' ? message.slice(0, 280) : undefined,
    };
  }

  return { httpStatus, hint: 'empty_body' };
};

const createChargilyCheckout = async ({
  amount,
  customerEmail,
  description,
  successUrl,
  failureUrl,
  webhookUrl,
  metadata,
}) => {
  if (!isChargilyConfigured()) {
    const err = new Error('CHARGILY_CONFIG_MISSING');
    err.code = 'CHARGILY_CONFIG_MISSING';
    throw err;
  }

  const bearer = getBearerToken();

  const payload = {
    amount: Number(amount),
    currency: 'dzd',
    payment_method: 'edahabia',
    success_url: successUrl,
    failure_url: failureUrl,
    webhook_endpoint: webhookUrl,
    description,
    locale: 'en',
    metadata: normalizeMetadata(metadata),
  };

  try {
    const response = await axios.post(`${getBaseUrl()}/checkouts`, payload, {
      headers: {
        Authorization: `Bearer ${bearer}`,
        'Content-Type': 'application/json',
      },
      timeout: 20000,
    });

    return response.data;
  } catch (error) {
    const sanitized = sanitizeChargilyAxiosError(error);
    const wrapped = new Error('CHARGILY_PROVIDER_ERROR');
    wrapped.code = 'CHARGILY_PROVIDER_ERROR';
    wrapped.providerStatus = sanitized.httpStatus;
    wrapped.providerHint = sanitized.hint;
    wrapped.providerMessage = sanitized.message;
    wrapped.cause = error;
    throw wrapped;
  }
};

const getChargilyCheckout = async (checkoutId) => {
  if (!isChargilyConfigured()) {
    const err = new Error('CHARGILY_CONFIG_MISSING');
    err.code = 'CHARGILY_CONFIG_MISSING';
    throw err;
  }

  const id = String(checkoutId || '').trim();
  if (!id) {
    const err = new Error('CHARGILY_CHECKOUT_ID_MISSING');
    err.code = 'CHARGILY_CHECKOUT_ID_MISSING';
    throw err;
  }

  try {
    const response = await axios.get(`${getBaseUrl()}/checkouts/${encodeURIComponent(id)}`, {
      headers: {
        Authorization: `Bearer ${getBearerToken()}`,
        'Content-Type': 'application/json',
      },
      timeout: 20000,
    });

    return response.data;
  } catch (error) {
    const sanitized = sanitizeChargilyAxiosError(error);
    const wrapped = new Error('CHARGILY_PROVIDER_ERROR');
    wrapped.code = 'CHARGILY_PROVIDER_ERROR';
    wrapped.providerStatus = sanitized.httpStatus;
    wrapped.providerHint = sanitized.hint;
    wrapped.providerMessage = sanitized.message;
    wrapped.cause = error;
    throw wrapped;
  }
};

const verifyChargilySignature = (payload, signature) => {
  const secretKey = getBearerToken();
  if (!signature || !secretKey) {
    return false;
  }

  let normalizedSignature = String(signature).trim().toLowerCase();
  if (normalizedSignature.startsWith('sha256=')) {
    normalizedSignature = normalizedSignature.slice(7);
  }

  if (!/^[0-9a-f]+$/.test(normalizedSignature)) {
    return false;
  }

  const computedSignature = crypto
    .createHmac('sha256', secretKey)
    .update(payload, 'utf8')
    .digest('hex');

  const receivedBuffer = Buffer.from(normalizedSignature, 'utf8');
  const expectedBuffer = Buffer.from(computedSignature, 'utf8');
  if (receivedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  try {
    return crypto.timingSafeEqual(receivedBuffer, expectedBuffer);
  } catch {
    return false;
  }
};

module.exports = {
  createChargilyCheckout,
  getChargilyCheckout,
  verifyChargilySignature,
  isChargilyConfigured,
  listMissingChargilyCredentialEnvNames,
  getBearerToken,
  sanitizeChargilyAxiosError,
};
