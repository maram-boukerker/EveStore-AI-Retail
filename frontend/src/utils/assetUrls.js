/**
 * Backend origin for uploads and static files. Used so /uploads/* resolves to the API host
 * (e.g. http://192.168.1.10:5000) when the SPA runs on another host/port (e.g. :3000).
 */
export const getBackendAssetBaseUrl = () => {
  const configuredBaseUrl =
    process.env.REACT_APP_API_BASE_URL ||
    process.env.REACT_APP_BACKEND_URL ||
    process.env.REACT_APP_API_URL;

  if (configuredBaseUrl) {
    return String(configuredBaseUrl)
      .trim()
      .replace(/\/api\/?$/, "")
      .replace(/\/+$/, "");
  }

  if (typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:5000`;
  }

  return "http://localhost:5000";
};

/**
 * Turn relative upload paths into absolute URLs on the backend origin.
 */
export const normalizeAssetUrl = (value) => {
  if (!value || typeof value !== "string") {
    return "";
  }

  const normalized = value.trim();

  if (!normalized) {
    return "";
  }

  if (/^https?:\/\//i.test(normalized)) {
    const uploadsIdx = normalized.indexOf("/uploads/");
    if (uploadsIdx >= 0) {
      const base = getBackendAssetBaseUrl();
      if (base) {
        return `${base.replace(/\/+$/, "")}${normalized.slice(uploadsIdx)}`;
      }
    }
    return normalized;
  }

  if (normalized.startsWith("/uploads/")) {
    return `${getBackendAssetBaseUrl()}${normalized}`;
  }

  if (normalized.startsWith("uploads/")) {
    return `${getBackendAssetBaseUrl()}/${normalized}`;
  }

  const uploadsIdx = normalized.indexOf("/uploads/");
  if (uploadsIdx >= 0) {
    return `${getBackendAssetBaseUrl()}${normalized.slice(uploadsIdx)}`;
  }

  return normalized;
};
