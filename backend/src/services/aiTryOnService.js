const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { resolvePreparedProviderGarmentImage } = require('./garmentImageForProvider');
const { createGarmentImageNotPublicError } = require('../utils/publicAssetUrls');

const DEFAULT_REPLICATE_BASE_URL = 'https://api.replicate.com/v1';
/** Default: `cuuupid/idm-vton` version (override via REPLICATE_MODEL_VERSION or product.aiTryOnEndpoint). */
const DEFAULT_REPLICATE_MODEL_VERSION =
  '0513734a452173b8173e907e3a59d19a36266e55b48528559432bd21c7d7e985';
const DEFAULT_TIMEOUT_MS = 45000;
const DEFAULT_POLL_INTERVAL_MS = 1200;
const MAX_INLINE_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_FASHN_UPLOAD_EDGE_PX = 2000;
const FASHN_MAX_WAIT_MS = 180000;
const FASHN_POLL_INTERVAL_MS = 3000;
const DEFAULT_FAL_BASE_URL = 'https://queue.fal.run';
const DEFAULT_FAL_MODEL_ID = 'fal-ai/image-apps-v2/virtual-try-on';
const DEFAULT_FASHN_BASE_URL = 'https://api.fashn.ai/v1';
const DEFAULT_FASHN_MODEL_NAME = 'tryon-v1.6';

const resolveText = (value) => {
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }
  if (value && typeof value === 'object') {
    return value.en || value.fr || value.ar || Object.values(value).find((item) => typeof item === 'string' && item.trim()) || '';
  }
  return '';
};

/**
 * `garment_des` for Replicate `cuuupid/idm-vton` — short text from product catalog data.
 */
const buildGarmentDescription = (product = {}) => {
  const name = resolveText(product.name) || (product.slug ? String(product.slug).replace(/-/g, ' ') : '') || 'fashion garment';
  const desc = resolveText(product.description);
  if (desc) {
    const short = desc.length > 320 ? `${desc.slice(0, 317).trim()}...` : desc;
    return `${name}. ${short}`.trim();
  }
  return name;
};

/** Legacy / API metadata (same semantics as garment description for try-on). */
const buildTryOnPrompt = (product = {}) => buildGarmentDescription(product);

const hasUsableProductImageForTryOn = (product = {}) => {
  const imageSource = Array.isArray(product.images) ? product.images : [];
  return imageSource.some((entry) => typeof entry === 'string' && entry.trim());
};

const resolveUserImageInput = async ({ uploadedFilePath, fallbackImage }) => {
  if (uploadedFilePath) {
    const transformed = await sharp(uploadedFilePath)
      .rotate()
      .resize({
        width: MAX_FASHN_UPLOAD_EDGE_PX,
        height: MAX_FASHN_UPLOAD_EDGE_PX,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();

    if (!transformed.length || transformed.length > MAX_INLINE_IMAGE_BYTES) {
      const error = new Error('Uploaded image is too large for AI processing.');
      error.statusCode = 400;
      throw error;
    }

    return `data:image/jpeg;base64,${transformed.toString('base64')}`;
  }

  if (typeof fallbackImage === 'string' && fallbackImage.trim()) {
    return fallbackImage.trim();
  }

  const error = new Error('Please upload a photo to continue');
  error.statusCode = 400;
  throw error;
};

/** Replicate prediction `version` is a 64-char hex digest (not an API path like `/api/ai-try-on`). */
const looksLikeReplicateVersionId = (value) => typeof value === 'string' && /^[0-9a-f]{64}$/i.test(value.trim());
const looksLikeFalModelId = (value) =>
  typeof value === 'string' &&
  value.trim().includes('/') &&
  !value.trim().startsWith('/') &&
  !looksLikeReplicateVersionId(value);
const looksLikeFashnModelName = (value) => typeof value === 'string' && /^tryon/i.test(value.trim());

const getReplicateConfig = (product = {}) => {
  const token = process.env.REPLICATE_API_TOKEN || '';
  const baseUrl = process.env.REPLICATE_BASE_URL || DEFAULT_REPLICATE_BASE_URL;
  const rawEndpoint = String(product.aiTryOnEndpoint || '').trim();
  const fromProduct = looksLikeReplicateVersionId(rawEndpoint) ? rawEndpoint : '';
  const fromEnv = String(process.env.REPLICATE_MODEL_VERSION || '').trim();
  const modelVersion = (fromProduct || fromEnv || DEFAULT_REPLICATE_MODEL_VERSION).trim();
  return { token, baseUrl, modelVersion };
};

const getFalConfig = (product = {}) => {
  const token = String(process.env.FAL_KEY || process.env.FAL_API_KEY || '').trim();
  const baseUrl = String(process.env.FAL_BASE_URL || DEFAULT_FAL_BASE_URL).trim().replace(/\/+$/, '');
  const endpointCandidate = String(product.aiTryOnEndpoint || '').trim();
  const modelIdFromProduct = looksLikeFalModelId(endpointCandidate) ? endpointCandidate : '';
  const modelIdFromEnv = String(process.env.FAL_MODEL_ID || '').trim();
  const modelId = modelIdFromProduct || modelIdFromEnv || DEFAULT_FAL_MODEL_ID;
  return { token, baseUrl, modelId };
};

const getFashnConfig = (product = {}) => {
  const token = String(process.env.FASHN_API_KEY || '').trim();
  const baseUrl = String(process.env.FASHN_BASE_URL || DEFAULT_FASHN_BASE_URL).trim().replace(/\/+$/, '');
  const endpointCandidate = String(product.aiTryOnEndpoint || '').trim();
  const modelNameFromProduct = looksLikeFashnModelName(endpointCandidate) ? endpointCandidate : '';
  const modelNameFromEnv = String(process.env.FASHN_MODEL_NAME || '').trim();
  const modelName = modelNameFromProduct || modelNameFromEnv || DEFAULT_FASHN_MODEL_NAME;
  return { token, baseUrl, modelName };
};

const parseOutputImage = (output) => {
  if (typeof output === 'string') {
    return output;
  }
  if (Array.isArray(output)) {
    return output.find((entry) => typeof entry === 'string' && /^https?:\/\//i.test(entry)) || '';
  }
  if (output && typeof output === 'object') {
    if (typeof output.image === 'string') {
      return output.image;
    }
    if (typeof output.url === 'string') {
      return output.url;
    }
  }
  return '';
};

const parseFalImageUrl = (payload = {}) => {
  if (payload && Array.isArray(payload.images)) {
    const image = payload.images.find((entry) => entry && typeof entry === 'object' && typeof entry.url === 'string');
    if (image?.url) {
      return image.url;
    }
  }
  if (payload && typeof payload.image === 'string') {
    return payload.image;
  }
  if (payload && typeof payload.url === 'string') {
    return payload.url;
  }
  return '';
};

const parseFashnImageUrl = (payload = {}) => {
  if (payload && Array.isArray(payload.output)) {
    const url = payload.output.find((entry) => typeof entry === 'string' && /^https?:\/\//i.test(entry));
    if (url) {
      return url;
    }
  }
  return '';
};

const waitForReplicatePrediction = async ({ getUrl, headers, timeoutMs, pollIntervalMs }) => {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const response = await fetch(getUrl, { method: 'GET', headers });
    if (!response.ok) {
      const body = await response.text();
      const error = new Error(`Replicate polling failed: ${body || response.statusText}`);
      error.statusCode = 502;
      throw error;
    }

    const payload = await response.json();
    const status = payload.status;
    if (status === 'succeeded') {
      const imageUrl = parseOutputImage(payload.output);
      if (!imageUrl) {
        const error = new Error('AI provider returned no generated image.');
        error.statusCode = 502;
        throw error;
      }
      return { imageUrl, raw: payload };
    }

    if (status === 'failed' || status === 'canceled') {
      const error = new Error(payload.error || 'AI provider failed to generate image.');
      error.statusCode = 502;
      throw error;
    }

    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }

  const timeoutError = new Error('AI try-on timed out. Please try again with another photo.');
  timeoutError.statusCode = 504;
  throw timeoutError;
};

const runReplicateTryOn = async ({ product, userImageInput }) => {
  const { token, baseUrl, modelVersion } = getReplicateConfig(product);
  if (!token || !modelVersion) {
    const error = new Error('AI Try-On provider is not configured yet.');
    error.statusCode = 503;
    throw error;
  }

  const garmentImage = await resolvePreparedProviderGarmentImage(product);
  console.log('[AI Try-On] provider garment image:', garmentImage);

  const headers = {
    Authorization: `Token ${token}`,
    'Content-Type': 'application/json',
  };

  const garmentDes = buildGarmentDescription(product);

  const predictionBody = {
    version: modelVersion,
    input: {
      garm_img: garmentImage,
      human_img: userImageInput,
      garment_des: garmentDes,
    },
  };

  const createResponse = await fetch(`${baseUrl}/predictions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(predictionBody),
  });

  if (!createResponse.ok) {
    const body = await createResponse.text();
    const error = new Error(`Replicate request failed: ${body || createResponse.statusText}`);
    error.statusCode = createResponse.status >= 500 ? 502 : 400;
    throw error;
  }

  const createdPrediction = await createResponse.json();
  const status = createdPrediction.status;
  if (status === 'succeeded') {
    const immediateImageUrl = parseOutputImage(createdPrediction.output);
    if (!immediateImageUrl) {
      const error = new Error('AI provider returned no generated image.');
      error.statusCode = 502;
      throw error;
    }
    return { imageUrl: immediateImageUrl, raw: createdPrediction };
  }

  const pollUrl = createdPrediction.urls?.get;
  if (!pollUrl) {
    const error = new Error('AI provider response is missing polling URL.');
    error.statusCode = 502;
    throw error;
  }

  return waitForReplicatePrediction({
    getUrl: pollUrl,
    headers,
    timeoutMs: Number(process.env.AI_TRY_ON_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS,
    pollIntervalMs: Number(process.env.AI_TRY_ON_POLL_INTERVAL_MS) || DEFAULT_POLL_INTERVAL_MS,
  });
};

const waitForFalCompletion = async ({ statusUrl, headers, timeoutMs, pollIntervalMs }) => {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const statusResponse = await fetch(`${statusUrl}?logs=1`, {
      method: 'GET',
      headers,
    });
    if (!statusResponse.ok) {
      const body = await statusResponse.text();
      const error = new Error(`fal.ai status polling failed: ${body || statusResponse.statusText}`);
      error.statusCode = 502;
      throw error;
    }

    const statusPayload = await statusResponse.json();
    const status = String(statusPayload?.status || '').toUpperCase();
    if (status === 'COMPLETED') {
      return;
    }

    if (status === 'FAILED' || status === 'CANCELED') {
      const error = new Error(statusPayload?.error || 'fal.ai failed to generate image.');
      error.statusCode = 502;
      throw error;
    }

    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }

  const timeoutError = new Error('AI try-on timed out. Please try again with another photo.');
  timeoutError.statusCode = 504;
  throw timeoutError;
};

const runFalTryOn = async ({ product, userImageInput }) => {
  const { token, baseUrl, modelId } = getFalConfig(product);
  if (!token) {
    const error = new Error('fal.ai provider is not configured yet.');
    error.statusCode = 503;
    throw error;
  }

  const clothingImageUrl = await resolvePreparedProviderGarmentImage(product);
  console.log('[AI Try-On] provider garment image:', clothingImageUrl);

  const headers = {
    Authorization: `Key ${token}`,
    'Content-Type': 'application/json',
  };

  const submitBody = {
    person_image_url: userImageInput,
    clothing_image_url: clothingImageUrl,
    preserve_pose: true,
  };

  const submitResponse = await fetch(`${baseUrl}/${modelId}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(submitBody),
  });

  if (!submitResponse.ok) {
    const body = await submitResponse.text();
    const error = new Error(`fal.ai request failed: ${body || submitResponse.statusText}`);
    error.statusCode = submitResponse.status >= 500 ? 502 : 400;
    throw error;
  }

  const submitPayload = await submitResponse.json();
  const requestId = submitPayload?.request_id;
  if (!requestId) {
    const error = new Error('fal.ai response is missing request_id.');
    error.statusCode = 502;
    throw error;
  }

  const statusUrl = `${baseUrl}/${modelId}/requests/${requestId}/status`;
  await waitForFalCompletion({
    statusUrl,
    headers,
    timeoutMs: Number(process.env.AI_TRY_ON_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS,
    pollIntervalMs: Number(process.env.AI_TRY_ON_POLL_INTERVAL_MS) || DEFAULT_POLL_INTERVAL_MS,
  });

  const resultResponse = await fetch(`${baseUrl}/${modelId}/requests/${requestId}`, {
    method: 'GET',
    headers,
  });

  if (!resultResponse.ok) {
    const body = await resultResponse.text();
    const error = new Error(`fal.ai result retrieval failed: ${body || resultResponse.statusText}`);
    error.statusCode = 502;
    throw error;
  }

  const resultPayload = await resultResponse.json();
  const imageUrl = parseFalImageUrl(resultPayload);
  if (!imageUrl) {
    const error = new Error('fal.ai returned no generated image.');
    error.statusCode = 502;
    throw error;
  }

  return { imageUrl, raw: resultPayload };
};

const waitForFashnCompletion = async ({ baseUrl, predictionId, headers, timeoutMs, pollIntervalMs }) => {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const statusResponse = await fetch(`${baseUrl}/status/${predictionId}`, {
      method: 'GET',
      headers,
    });

    if (!statusResponse.ok) {
      const body = await statusResponse.text();
      const error = new Error(`FASHN status polling failed: ${body || statusResponse.statusText}`);
      error.statusCode = 502;
      throw error;
    }

    const payload = await statusResponse.json();
    const status = String(payload?.status || '').toLowerCase();
    const elapsedSeconds = Math.round((Date.now() - startedAt) / 1000);

    console.log('Polling FASHN:', {
      predictionId,
      elapsedSeconds,
      status,
      error: payload?.error || null,
    });

    if (status === 'completed') {
      return payload;
    }

    if (status === 'failed') {
      const errorMessage =
        (payload?.error && (payload.error.message || payload.error.detail || payload.error.type)) ||
        'FASHN failed to generate image.';
      const error = new Error(errorMessage);
      error.statusCode = 502;
      throw error;
    }

    if (!['starting', 'in_queue', 'processing'].includes(status)) {
      const error = new Error(`Unexpected FASHN status "${status || 'unknown'}" while polling prediction ${predictionId}.`);
      error.statusCode = 502;
      throw error;
    }

    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }

  const timeoutError = new Error('AI try-on timed out. Please try again with another photo.');
  timeoutError.statusCode = 504;
  throw timeoutError;
};

const runFashnTryOn = async ({ product, userImageInput }) => {
  const { token, baseUrl, modelName } = getFashnConfig(product);
  if (!token) {
    const error = new Error('FASHN provider is not configured yet.');
    error.statusCode = 503;
    throw error;
  }

  const garmentImage = await resolvePreparedProviderGarmentImage(product);
  console.log('[AI Try-On] provider garment image:', garmentImage);

  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  const runBody = {
    model_name: modelName,
    inputs: {
      model_image: userImageInput,
      garment_image: garmentImage,
    },
  };

  const runResponse = await fetch(`${baseUrl}/run`, {
    method: 'POST',
    headers,
    body: JSON.stringify(runBody),
  });

  if (!runResponse.ok) {
    const body = await runResponse.text();
    const error = new Error(`FASHN run request failed: ${body || runResponse.statusText}`);
    error.statusCode = runResponse.status >= 500 ? 502 : 400;
    throw error;
  }

  const runPayload = await runResponse.json();
  const predictionId = runPayload?.id;
  if (!predictionId) {
    const error = new Error('FASHN response is missing prediction id.');
    error.statusCode = 502;
    throw error;
  }

  const finalPayload = await waitForFashnCompletion({
    baseUrl,
    predictionId,
    headers,
    timeoutMs: Number(process.env.FASHN_AI_TRY_ON_TIMEOUT_MS) || FASHN_MAX_WAIT_MS,
    pollIntervalMs: Number(process.env.FASHN_AI_TRY_ON_POLL_INTERVAL_MS) || FASHN_POLL_INTERVAL_MS,
  });

  const imageUrl = parseFashnImageUrl(finalPayload);
  if (!imageUrl) {
    const error = new Error('FASHN returned no generated image.');
    error.statusCode = 502;
    throw error;
  }

  return { imageUrl, raw: finalPayload };
};

const runAiTryOn = async ({ product, uploadedFilePath, fallbackImage }) => {
  const requestedProvider = String(product.aiTryOnProvider || 'fashn').toLowerCase();
  const provider = ['', 'fashn', 'fal', 'replicate', 'gemini'].includes(requestedProvider)
    ? requestedProvider || 'fashn'
    : requestedProvider;
  const userImageInput = await resolveUserImageInput({ uploadedFilePath, fallbackImage });

  let result;
  if (provider === 'fashn') {
    result = await runFashnTryOn({ product, userImageInput });
  } else if (provider === 'fal') {
    result = await runFalTryOn({ product, userImageInput });
  } else if (provider === 'replicate' || provider === 'gemini') {
    result = await runReplicateTryOn({ product, userImageInput });
  } else {
    const error = new Error(`Unsupported AI Try-On provider "${provider}".`);
    error.statusCode = 422;
    throw error;
  }

  const garmentDes = buildGarmentDescription(product);
  return {
    success: true,
    provider: provider === 'gemini' ? 'replicate' : provider,
    imageUrl: result.imageUrl,
    message: 'AI try-on generated successfully. If fit looks off, retry with a clearer front-facing photo.',
    warning: null,
    garment_des: garmentDes,
    prompt: garmentDes,
    raw: result.raw,
  };
};

module.exports = {
  runAiTryOn,
  hasUsableProductImageForTryOn,
  resolvePreparedProviderGarmentImage,
  buildGarmentDescription,
  buildTryOnPrompt,
  createGarmentImageNotPublicError,
};
