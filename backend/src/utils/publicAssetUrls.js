/**
 * Public HTTPS origin for assets that external services (e.g. FASHN) must fetch.
 * Prefer AI_PROVIDER_PUBLIC_ASSET_ORIGIN; fallback BACKEND_PUBLIC_URL.
 */
const getPublicAssetBaseUrl = () =>
  String(process.env.AI_PROVIDER_PUBLIC_ASSET_ORIGIN || process.env.BACKEND_PUBLIC_URL || '')
    .trim()
    .replace(/\/+$/, '');

const normalizePublicUploadUrl = (url) => {
  if (!url) {
    return url;
  }

  const value = String(url).trim();
  const publicBase = getPublicAssetBaseUrl();

  const uploadIndex = value.indexOf('/uploads/');
  if (uploadIndex !== -1 && publicBase) {
    return `${publicBase}${value.slice(uploadIndex)}`;
  }

  if (value.startsWith('/uploads/') && publicBase) {
    return `${publicBase}${value}`;
  }

  return value;
};

const isPrivateOrLocalHostname = (hostname = '') => {
  const host = String(hostname || '').trim().toLowerCase();
  if (!host) {
    return true;
  }
  if (host === 'localhost' || host === '0.0.0.0' || host === '::1' || host.endsWith('.local')) {
    return true;
  }
  if (/^127\./.test(host)) {
    return true;
  }
  if (/^10\./.test(host) || /^192\.168\./.test(host)) {
    return true;
  }
  const private172 = host.match(/^172\.(\d{1,3})\./);
  if (private172) {
    const second = Number(private172[1]);
    if (second >= 16 && second <= 31) {
      return true;
    }
  }
  return false;
};

const isPublicHttpsAssetUrl = (value = '') => {
  if (!value || typeof value !== 'string') {
    return false;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') {
      return false;
    }
    return !isPrivateOrLocalHostname(parsed.hostname);
  } catch {
    return false;
  }
};

const TUNNEL_HOST_SNIPPETS = ['loca.lt', 'trycloudflare.com', 'trycloudflare.net'];

const isTunnelOrUnsafeHostname = (hostname = '') => {
  const host = String(hostname || '').trim().toLowerCase();
  if (!host || isPrivateOrLocalHostname(host)) {
    return true;
  }
  return TUNNEL_HOST_SNIPPETS.some((snippet) => host === snippet || host.endsWith(`.${snippet}`) || host.includes(snippet));
};

const isCloudinaryAssetUrl = (value = '') => {
  if (!value || typeof value !== 'string') {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && parsed.hostname.includes('res.cloudinary.com');
  } catch {
    return false;
  }
};

const isDirectProviderSafeUrl = (value = '') => {
  if (!isPublicHttpsAssetUrl(value)) {
    return false;
  }
  try {
    const parsed = new URL(value);
    if (isTunnelOrUnsafeHostname(parsed.hostname)) {
      return false;
    }
    if (parsed.pathname.includes('/uploads/')) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

const createGarmentImageNotPublicError = () => {
  const error = new Error(
    'AI Try-On needs Cloudinary or another direct public image URL for garment images.',
  );
  error.statusCode = 422;
  error.code = 'AI_GARMENT_IMAGE_NOT_PUBLIC';
  return error;
};

module.exports = {
  getPublicAssetBaseUrl,
  normalizePublicUploadUrl,
  isPrivateOrLocalHostname,
  isTunnelOrUnsafeHostname,
  isCloudinaryAssetUrl,
  isDirectProviderSafeUrl,
  isPublicHttpsAssetUrl,
  createGarmentImageNotPublicError,
};
