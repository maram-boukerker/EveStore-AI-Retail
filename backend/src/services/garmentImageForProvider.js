const fs = require('fs');
const path = require('path');
const { uploadRoot } = require('../middleware/upload');
const { isCloudinaryConfigured, uploadGarmentImageFromPath } = require('../utils/cloudinary');
const {
  normalizePublicUploadUrl,
  isCloudinaryAssetUrl,
  isDirectProviderSafeUrl,
  createGarmentImageNotPublicError,
} = require('../utils/publicAssetUrls');

const garmentCloudinaryCache = new Map();

const extractUploadsRelativePath = (value = '') => {
  const trimmed = String(value).trim();
  const uploadIndex = trimmed.indexOf('/uploads/');
  if (uploadIndex === -1) {
    return '';
  }

  const pathname = trimmed.slice(uploadIndex).split('?')[0].split('#')[0];
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length !== 2 || segments[0] !== 'uploads') {
    return '';
  }

  const filename = segments[1];
  if (!filename || filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return '';
  }

  return `/uploads/${filename}`;
};

const resolveLocalUploadAbsolutePath = (uploadsRelativePath) => {
  const filename = path.basename(uploadsRelativePath);
  const resolved = path.resolve(uploadRoot, filename);
  const uploadsRootResolved = path.resolve(uploadRoot);

  if (!resolved.startsWith(uploadsRootResolved)) {
    return null;
  }

  return resolved;
};

const uploadLocalGarmentToCloudinary = async (uploadsRelativePath) => {
  const filename = path.basename(uploadsRelativePath);
  const cached = garmentCloudinaryCache.get(filename);
  if (cached) {
    return cached;
  }

  if (!isCloudinaryConfigured()) {
    throw createGarmentImageNotPublicError();
  }

  const localPath = resolveLocalUploadAbsolutePath(uploadsRelativePath);
  if (!localPath || !fs.existsSync(localPath)) {
    throw createGarmentImageNotPublicError();
  }

  const secureUrl = await uploadGarmentImageFromPath(localPath);
  garmentCloudinaryCache.set(filename, secureUrl);
  return secureUrl;
};

/**
 * Resolve a garment image URL safe for FASHN/fal/Replicate (direct HTTPS, no tunnel auth pages).
 */
const prepareGarmentImageForProvider = async (inputUrl) => {
  const trimmed = typeof inputUrl === 'string' ? inputUrl.trim() : '';
  if (!trimmed) {
    throw createGarmentImageNotPublicError();
  }

  const normalized = normalizePublicUploadUrl(trimmed) || trimmed;

  if (isCloudinaryAssetUrl(normalized)) {
    return normalized;
  }

  const uploadsPath =
    extractUploadsRelativePath(normalized) || extractUploadsRelativePath(trimmed);

  if (uploadsPath) {
    return uploadLocalGarmentToCloudinary(uploadsPath);
  }

  if (isDirectProviderSafeUrl(normalized)) {
    return normalized;
  }

  throw createGarmentImageNotPublicError();
};

const resolvePreparedProviderGarmentImage = async (product = {}) => {
  const imageSource = Array.isArray(product.images) ? product.images : [];
  const candidates = imageSource
    .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
    .filter(Boolean);

  let lastError = createGarmentImageNotPublicError();

  for (const imagePath of candidates) {
    try {
      return await prepareGarmentImageForProvider(imagePath);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
};

const productNeedsCloudinaryForTryOn = (product = {}) => {
  const imageSource = Array.isArray(product.images) ? product.images : [];
  return imageSource.some((entry) => {
    const value = typeof entry === 'string' ? entry.trim() : '';
    if (!value) {
      return false;
    }
    if (isCloudinaryAssetUrl(value)) {
      return false;
    }
    return value.includes('/uploads/') || extractUploadsRelativePath(value);
  });
};

module.exports = {
  prepareGarmentImageForProvider,
  resolvePreparedProviderGarmentImage,
  productNeedsCloudinaryForTryOn,
  extractUploadsRelativePath,
};
