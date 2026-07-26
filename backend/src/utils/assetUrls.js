const normalizeString = (value) => {
  if (typeof value !== "string") {
    return value;
  }

  return value.trim();
};

/**
 * Storefront/API asset paths stay relative (or unchanged external URLs).
 * Do not prefix with BACKEND_PUBLIC_URL here — that is reserved for webhooks
 * and for AI provider garment URLs (see garmentImageForProvider.prepareGarmentImageForProvider).
 */
const resolveAssetUrl = (value) => {
  const normalized = normalizeString(value);

  if (!normalized) {
    return normalized;
  }

  if (/^https?:\/\//i.test(normalized)) {
    try {
      const parsedUrl = new URL(normalized);

      if (parsedUrl.pathname.startsWith("/uploads/")) {
        return parsedUrl.pathname;
      }

      return normalized;
    } catch (error) {
      return normalized;
    }
  }

  if (normalized.startsWith("/uploads/")) {
    return normalized;
  }

  return normalized;
};

const resolveAssetArray = (values) =>
  Array.isArray(values) ? values.map((value) => resolveAssetUrl(value)).filter(Boolean) : [];

module.exports = {
  resolveAssetArray,
  resolveAssetUrl,
};
