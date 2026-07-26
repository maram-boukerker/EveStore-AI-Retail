import { normalizeAssetUrl } from "../utils/assetUrls";

const DEFAULT_PRODUCT_DESCRIPTION = "Elegant product selected from the Eve collection.";
const DEFAULT_CARE_INSTRUCTIONS = "Dry clean only. Store in a cool, dry place.";
const DEFAULT_SHIPPING_INFO =
  "Free shipping in orders over 20000 DA. Standard delivery in 3-5 business days.";
const DEFAULT_RETURN_INFO =
  "Returns accepted within 7 days for unworn items with original tags.";

export const PRODUCT_IMMERSIVE_TYPES = Object.freeze({
  THREE_D: "3d",
  AI_TRY_ON: "aiTryOn",
  AR: "ar",
  VIRTUAL_TRY_ON: "virtualTryOn",
});

export const PRODUCT_IMMERSIVE_MODES = Object.freeze({
  NONE: "none",
  THREE_D: "3d",
  THREE_D_AR: "3d_ar",
  THREE_D_VIRTUAL_TRY_ON: "3d_virtual_try_on",
});

export const PRODUCT_AR_LEVELS = Object.freeze({
  NONE: "none",
  BASIC: "basic",
  ADVANCED: "advanced",
});

export const PRODUCT_REALTIME_MODES = Object.freeze({
  NONE: "none",
  SPACE: "space",
  VIRTUAL_TRY_ON: "virtual_try_on",
});

const PRODUCT_IMMERSIVE_LABELS = Object.freeze({
  [PRODUCT_IMMERSIVE_TYPES.THREE_D]: "3D View",
  [PRODUCT_IMMERSIVE_TYPES.AI_TRY_ON]: "AI Try-On",
  [PRODUCT_IMMERSIVE_TYPES.AR]: "See in Your Space",
  [PRODUCT_IMMERSIVE_TYPES.VIRTUAL_TRY_ON]: "Virtual Try-On",
});

const PRODUCT_IMMERSIVE_DESCRIPTIONS = Object.freeze({
  [PRODUCT_IMMERSIVE_TYPES.THREE_D]:
    "Inspect the product from every angle with touch, drag, and zoom controls.",
  [PRODUCT_IMMERSIVE_TYPES.AI_TRY_ON]:
    "Upload a photo and preview an AI-generated try-on result powered by the configured provider.",
  [PRODUCT_IMMERSIVE_TYPES.AR]:
    "Place the product in your environment with a live real-time preview.",
  [PRODUCT_IMMERSIVE_TYPES.VIRTUAL_TRY_ON]:
    "Preview the product with a live camera-based virtual try-on experience.",
});

const toNumberOrFallback = (value, fallback = null) => {
  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) ? parsedValue : fallback;
};

const toTrimmedString = (value) => (typeof value === "string" ? value.trim() : "");

const toBooleanOrFallback = (value, fallback = false) =>
  typeof value === "boolean" ? value : fallback;

const normalizeProductImages = (imagesValue, imageValue) => {
  const normalizedImages = Array.isArray(imagesValue)
    ? imagesValue.map((image) => toTrimmedString(image)).filter(Boolean)
    : [];
  const fallbackImage = toTrimmedString(imageValue);

  if (!fallbackImage) {
    return normalizedImages;
  }

  if (!normalizedImages.length) {
    return [fallbackImage];
  }

  if (normalizedImages[0] === fallbackImage) {
    return normalizedImages;
  }

  return [fallbackImage, ...normalizedImages.filter((image) => image !== fallbackImage)];
};

const resolveEmbedUrl = (urlValue, embedCodeValue) => {
  const directUrl = toTrimmedString(urlValue);
  if (directUrl) {
    return directUrl;
  }

  const embedCode = toTrimmedString(embedCodeValue);
  if (!embedCode) {
    return "";
  }

  const iframeSrcMatch = embedCode.match(/src=["']([^"']+)["']/i);
  return iframeSrcMatch?.[1]?.trim() || "";
};

const readLegacyFeatures = (product) => {
  if (!product || typeof product.features !== "object" || Array.isArray(product.features)) {
    return {};
  }

  return product.features;
};

export const normalizeCollectionIds = (collectionIds) => {
  if (Array.isArray(collectionIds)) {
    return collectionIds
      .map((item) => toTrimmedString(item))
      .filter(Boolean);
  }

  const singleValue = toTrimmedString(collectionIds);
  if (singleValue) {
    return [singleValue];
  }

  return [];
};

const normalizeImmersiveMode = (modeValue) => {
  const normalizedMode = toTrimmedString(modeValue).toLowerCase();
  const validModes = new Set(Object.values(PRODUCT_IMMERSIVE_MODES));
  return validModes.has(normalizedMode) ? normalizedMode : "";
};

const normalizeArLevel = (levelValue) => {
  const normalizedLevel = toTrimmedString(levelValue).toLowerCase();
  const validLevels = new Set(Object.values(PRODUCT_AR_LEVELS));
  return validLevels.has(normalizedLevel) ? normalizedLevel : "";
};

const normalizeRealtimeMode = (modeValue) => {
  const normalizedMode = toTrimmedString(modeValue).toLowerCase();
  const validModes = new Set(Object.values(PRODUCT_REALTIME_MODES));
  return validModes.has(normalizedMode) ? normalizedMode : "";
};

const resolveLegacyImmersiveMode = ({
  has3D,
  hasAR,
  hasVirtualTryOn,
  modelUrl,
  arEmbedUrl,
  virtualTryOnEmbedUrl,
}) => {
  const hasValid3D = Boolean(has3D && modelUrl);

  if (!hasValid3D) {
    return PRODUCT_IMMERSIVE_MODES.NONE;
  }

  if (hasVirtualTryOn && virtualTryOnEmbedUrl) {
    return PRODUCT_IMMERSIVE_MODES.THREE_D_VIRTUAL_TRY_ON;
  }

  if (hasAR && arEmbedUrl) {
    return PRODUCT_IMMERSIVE_MODES.THREE_D_AR;
  }

  return PRODUCT_IMMERSIVE_MODES.THREE_D;
};

const getLegacyRealtimeMode = (legacyMode, legacyArEmbedUrl, legacyVirtualTryOnEmbedUrl) => {
  if (
    legacyMode === PRODUCT_IMMERSIVE_MODES.THREE_D_VIRTUAL_TRY_ON &&
    legacyVirtualTryOnEmbedUrl
  ) {
    return PRODUCT_REALTIME_MODES.VIRTUAL_TRY_ON;
  }

  if (legacyMode === PRODUCT_IMMERSIVE_MODES.THREE_D_AR && legacyArEmbedUrl) {
    return PRODUCT_REALTIME_MODES.SPACE;
  }

  return PRODUCT_REALTIME_MODES.NONE;
};

const getFeatureRealtimeMode = (legacyFeatures, product) => {
  if (
    toBooleanOrFallback(product?.hasVirtualTryOn, false) ||
    toBooleanOrFallback(legacyFeatures.virtualTryOn, false)
  ) {
    return PRODUCT_REALTIME_MODES.VIRTUAL_TRY_ON;
  }

  if (
    toBooleanOrFallback(product?.hasAR, false) ||
    toBooleanOrFallback(legacyFeatures.seeInSpace, false)
  ) {
    return PRODUCT_REALTIME_MODES.SPACE;
  }

  return PRODUCT_REALTIME_MODES.NONE;
};

const getLegacyArLevel = (legacyMode, legacyAiTryOnEnabled) => {
  if (
    legacyMode === PRODUCT_IMMERSIVE_MODES.THREE_D_AR ||
    legacyMode === PRODUCT_IMMERSIVE_MODES.THREE_D_VIRTUAL_TRY_ON
  ) {
    return PRODUCT_AR_LEVELS.ADVANCED;
  }

  if (legacyAiTryOnEnabled) {
    return PRODUCT_AR_LEVELS.BASIC;
  }

  return PRODUCT_AR_LEVELS.NONE;
};

const deriveLegacyImmersiveMode = ({ has3DModel, realtimeMode }) => {
  if (!has3DModel) {
    return PRODUCT_IMMERSIVE_MODES.NONE;
  }

  if (realtimeMode === PRODUCT_REALTIME_MODES.VIRTUAL_TRY_ON) {
    return PRODUCT_IMMERSIVE_MODES.THREE_D_VIRTUAL_TRY_ON;
  }

  if (realtimeMode === PRODUCT_REALTIME_MODES.SPACE) {
    return PRODUCT_IMMERSIVE_MODES.THREE_D_AR;
  }

  return PRODUCT_IMMERSIVE_MODES.THREE_D;
};

export const getImmersiveModeRequirements = (modeValue) => {
  const immersiveMode =
    normalizeImmersiveMode(modeValue) || PRODUCT_IMMERSIVE_MODES.NONE;

  return {
    mode: immersiveMode,
    requiresModel3d:
      immersiveMode === PRODUCT_IMMERSIVE_MODES.THREE_D ||
      immersiveMode === PRODUCT_IMMERSIVE_MODES.THREE_D_AR ||
      immersiveMode === PRODUCT_IMMERSIVE_MODES.THREE_D_VIRTUAL_TRY_ON,
    requiresArEmbedUrl: immersiveMode === PRODUCT_IMMERSIVE_MODES.THREE_D_AR,
    requiresVirtualTryOnEmbedUrl:
      immersiveMode === PRODUCT_IMMERSIVE_MODES.THREE_D_VIRTUAL_TRY_ON,
  };
};

const hasExplicitArSchema = (product) => {
  if (!product || typeof product !== "object") {
    return false;
  }

  return Boolean(
    normalizeArLevel(product.arLevel) ||
      typeof product.has3DModel === "boolean" ||
      product.modelUrl != null ||
      typeof product.aiTryOnEnabled === "boolean" ||
      product.aiTryOnProvider != null ||
      product.aiTryOnEndpoint != null ||
      normalizeRealtimeMode(product.realtimeMode) ||
      product.realtimeProvider != null ||
      product.realtimeEmbedUrl != null ||
      product.realtimeLaunchUrl != null ||
      product.realtimeAssetId != null
  );
};

/**
 * @typedef {Object} ProductImmersiveOption
 * @property {"3d"|"aiTryOn"|"ar"|"virtualTryOn"} id
 * @property {string} label
 * @property {string} description
 * @property {string} modelUrl
 * @property {string} embedUrl
 * @property {string} provider
 * @property {string} endpoint
 */

/**
 * @typedef {Object} ProductModel
 * @property {number|string} id
 * @property {string|null} categoryId
 * @property {string[]} collectionIds
 * @property {string[]} colors
 * @property {string[]} sizes
 * @property {Array<Object>} reviews
 * @property {boolean} has3D
 * @property {boolean} has3DModel
 * @property {boolean} hasAR
 * @property {boolean} hasVirtualTryOn
 * @property {boolean} aiTryOnEnabled
 * @property {string} modelUrl
 * @property {string} model3dUrl
 * @property {string} arEmbedUrl
 * @property {string} virtualTryOnEmbedUrl
 * @property {string} realtimeMode
 * @property {string} arLevel
 * @property {"none"|"3d"|"3d_ar"|"3d_virtual_try_on"} immersiveMode
 * @property {boolean} immersiveEnabled
 * @property {string[]} images
 */

/**
 * Normalizes backend product data into a UI-safe product model.
 *
 * @param {Record<string, any>} product
 * @returns {ProductModel}
 */
export const normalizeProduct = (product = {}) => {
  const modelUrlRaw = toTrimmedString(product.modelUrl || product.model3dUrl);
  const modelUrl = modelUrlRaw ? normalizeAssetUrl(modelUrlRaw) || modelUrlRaw : "";
  const realtimeEmbedUrlRaw = resolveEmbedUrl(
    product.realtimeEmbedUrl,
    product.realtimeEmbedCode
  );
  const realtimeLaunchUrlRaw = resolveEmbedUrl(
    product.realtimeLaunchUrl,
    product.realtimeLaunchCode
  );
  const legacyArEmbedUrlRaw = resolveEmbedUrl(product.arEmbedUrl, product.arEmbedCode);
  const legacyVirtualTryOnEmbedUrlRaw = resolveEmbedUrl(
    product.virtualTryOnEmbedUrl,
    product.virtualTryOnEmbedCode
  );
  const realtimeEmbedUrl = realtimeEmbedUrlRaw
    ? normalizeAssetUrl(realtimeEmbedUrlRaw) || realtimeEmbedUrlRaw
    : "";
  const realtimeLaunchUrl = realtimeLaunchUrlRaw
    ? normalizeAssetUrl(realtimeLaunchUrlRaw) || realtimeLaunchUrlRaw
    : "";
  const legacyArEmbedUrl = legacyArEmbedUrlRaw
    ? normalizeAssetUrl(legacyArEmbedUrlRaw) || legacyArEmbedUrlRaw
    : "";
  const legacyVirtualTryOnEmbedUrl = legacyVirtualTryOnEmbedUrlRaw
    ? normalizeAssetUrl(legacyVirtualTryOnEmbedUrlRaw) || legacyVirtualTryOnEmbedUrlRaw
    : "";
  const rawImages = normalizeProductImages(product.images, product.image);
  const images = rawImages
    .map((image) => normalizeAssetUrl(image) || image)
    .filter(Boolean);
  const primaryImage = normalizeAssetUrl(images[0] || toTrimmedString(product.image)) || images[0] || "";
  const dressingRoomImage = toTrimmedString(product.dressingRoomImage);
  const dressingRoomAssetType = toTrimmedString(product.dressingRoomAssetType).toLowerCase();
  const dressingRoomOverlayImage = toTrimmedString(product.dressingRoomOverlayImage);
  const dressingRoomUpperImage = toTrimmedString(product.dressingRoomUpperImage);
  const dressingRoomLowerImage = toTrimmedString(product.dressingRoomLowerImage);
  const dressingRoomAccessoryImage = toTrimmedString(product.dressingRoomAccessoryImage);
  const dressingRoomLayer = toTrimmedString(product.dressingRoomLayer).toLowerCase();
  const dressingRoomPosition =
    product.dressingRoomPosition && typeof product.dressingRoomPosition === "object"
      ? product.dressingRoomPosition
      : null;
  const dressingRoomScaleRaw = Number(product.dressingRoomScale);
  const dressingRoomScale = Number.isFinite(dressingRoomScaleRaw) ? dressingRoomScaleRaw : null;
  const legacyFeatures = readLegacyFeatures(product);
  const explicitSchema = hasExplicitArSchema(product);

  let arLevel = PRODUCT_AR_LEVELS.NONE;
  let has3DModel = false;
  let aiTryOnEnabled = false;
  let realtimeMode = PRODUCT_REALTIME_MODES.NONE;
  let immersiveEnabled = false;

  if (explicitSchema) {
    arLevel = normalizeArLevel(product.arLevel) || PRODUCT_AR_LEVELS.NONE;
    has3DModel = Boolean(
      toBooleanOrFallback(product.has3DModel, Boolean(modelUrl)) && modelUrl
    );
    aiTryOnEnabled = Boolean(toBooleanOrFallback(product.aiTryOnEnabled, false));
    if (arLevel === PRODUCT_AR_LEVELS.NONE) {
      realtimeMode = PRODUCT_REALTIME_MODES.NONE;
      aiTryOnEnabled = false;
      /* 3D GLB preview does not require AR; show whenever a model URL exists */
      has3DModel = Boolean(modelUrl);
    } else {
      realtimeMode =
        normalizeRealtimeMode(product.realtimeMode) ||
        getFeatureRealtimeMode(legacyFeatures, product) ||
        PRODUCT_REALTIME_MODES.NONE;
    }
    immersiveEnabled = has3DModel || aiTryOnEnabled || realtimeMode !== PRODUCT_REALTIME_MODES.NONE;
  } else {
    const legacyMode =
      normalizeImmersiveMode(product.immersiveMode) ||
      resolveLegacyImmersiveMode({
        has3D: product.has3D,
        hasAR: product.hasAR,
        hasVirtualTryOn: product.hasVirtualTryOn,
        modelUrl,
        arEmbedUrl: legacyArEmbedUrl,
        virtualTryOnEmbedUrl: legacyVirtualTryOnEmbedUrl,
      });

    const legacyAiTryOnEnabled = Boolean(
      toBooleanOrFallback(product.aiTryOnEnabled, false) ||
        toBooleanOrFallback(legacyFeatures.aiTryOn, false)
    );

    has3DModel = Boolean(legacyMode !== PRODUCT_IMMERSIVE_MODES.NONE && modelUrl);
    aiTryOnEnabled = Boolean(legacyAiTryOnEnabled);
    realtimeMode = getLegacyRealtimeMode(
      legacyMode,
      legacyArEmbedUrl,
      legacyVirtualTryOnEmbedUrl
    );
    arLevel = getLegacyArLevel(legacyMode, aiTryOnEnabled);
    immersiveEnabled =
      legacyMode !== PRODUCT_IMMERSIVE_MODES.NONE &&
      toBooleanOrFallback(product.immersiveEnabled, legacyMode !== "");
  }

  const normalizedRealtimeProvider = toTrimmedString(
    product.realtimeProvider || product.immersiveProvider
  );
  const normalizedAiProvider = toTrimmedString(product.aiTryOnProvider);
  const normalizedAiEndpoint = toTrimmedString(product.aiTryOnEndpoint);
  const normalizedRealtimeMode =
    realtimeMode === PRODUCT_REALTIME_MODES.VIRTUAL_TRY_ON
      ? PRODUCT_REALTIME_MODES.VIRTUAL_TRY_ON
      : realtimeMode === PRODUCT_REALTIME_MODES.SPACE
        ? PRODUCT_REALTIME_MODES.SPACE
        : PRODUCT_REALTIME_MODES.NONE;
  const normalizedRealtimeUrl =
    realtimeLaunchUrl ||
    realtimeEmbedUrl ||
    (normalizedRealtimeMode === PRODUCT_REALTIME_MODES.SPACE ? legacyArEmbedUrl : "") ||
    (normalizedRealtimeMode === PRODUCT_REALTIME_MODES.VIRTUAL_TRY_ON
      ? legacyVirtualTryOnEmbedUrl
      : "");
  const hasAR =
    normalizedRealtimeMode === PRODUCT_REALTIME_MODES.SPACE && Boolean(normalizedRealtimeUrl);
  const hasVirtualTryOn =
    normalizedRealtimeMode === PRODUCT_REALTIME_MODES.VIRTUAL_TRY_ON &&
    Boolean(normalizedRealtimeUrl);
  const immersiveMode =
    immersiveEnabled || has3DModel
      ? deriveLegacyImmersiveMode({
          has3DModel,
          realtimeMode: normalizedRealtimeMode,
        })
      : PRODUCT_IMMERSIVE_MODES.NONE;

  return {
    ...product,
    id: toNumberOrFallback(product.id, product.id),
    categoryId: toTrimmedString(product.categoryId) || null,
    collectionIds: normalizeCollectionIds(
      product.collectionIds ||
        (Array.isArray(product.collections)
          ? product.collections.map((collection) => collection.id)
          : [])
    ),
    colors: Array.isArray(product.colors) ? product.colors : [],
    sizes: Array.isArray(product.sizes) ? product.sizes : [],
    reviews: Array.isArray(product.reviews) ? product.reviews : [],
    image: primaryImage,
    images,
    dressingRoomImage,
    dressingRoomAssetType,
    dressingRoomOverlayImage,
    dressingRoomUpperImage,
    dressingRoomLowerImage,
    dressingRoomAccessoryImage,
    dressingRoomLayer,
    dressingRoomPosition,
    dressingRoomScale,
    description: toTrimmedString(product.description) || DEFAULT_PRODUCT_DESCRIPTION,
    careInstructions: toTrimmedString(product.careInstructions) || DEFAULT_CARE_INSTRUCTIONS,
    shippingInfo: toTrimmedString(product.shippingInfo) || DEFAULT_SHIPPING_INFO,
    returnInfo: toTrimmedString(product.returnInfo) || DEFAULT_RETURN_INFO,
    arLevel,
    has3DModel,
    has3D: has3DModel,
    modelUrl,
    model3dUrl: modelUrl,
    aiTryOnEnabled,
    aiTryOnProvider: normalizedAiProvider,
    aiTryOnEndpoint: normalizedAiEndpoint,
    realtimeMode: normalizedRealtimeMode,
    realtimeProvider: normalizedRealtimeProvider,
    realtimeEmbedUrl,
    realtimeLaunchUrl,
    realtimeAssetId: toTrimmedString(product.realtimeAssetId),
    realtimeUrl: normalizedRealtimeUrl,
    arEmbedUrl: hasAR ? normalizedRealtimeUrl : "",
    virtualTryOnEmbedUrl: hasVirtualTryOn ? normalizedRealtimeUrl : "",
    immersiveMode,
    immersiveEnabled: immersiveEnabled || has3DModel,
    immersiveType: toTrimmedString(product.immersiveType),
    immersiveProvider: normalizedRealtimeProvider,
    hasAR,
    hasVirtualTryOn,
    variants: Array.isArray(product.variants) ? product.variants : [],
  };
};

/**
 * @param {ProductModel|Record<string, any>|null|undefined} product
 * @returns {ProductImmersiveOption[]}
 */
export const getProductImmersiveOptions = (product) => {
  if (!product) {
    return [];
  }

  const normalizedProduct = normalizeProduct(product);
  const options = [];

  if (normalizedProduct.has3DModel && normalizedProduct.modelUrl) {
    options.push({
      id: PRODUCT_IMMERSIVE_TYPES.THREE_D,
      label: PRODUCT_IMMERSIVE_LABELS[PRODUCT_IMMERSIVE_TYPES.THREE_D],
      description: PRODUCT_IMMERSIVE_DESCRIPTIONS[PRODUCT_IMMERSIVE_TYPES.THREE_D],
      modelUrl: normalizedProduct.modelUrl,
      embedUrl: "",
      provider: "",
      endpoint: "",
    });
  }

  if (normalizedProduct.aiTryOnEnabled) {
    options.push({
      id: PRODUCT_IMMERSIVE_TYPES.AI_TRY_ON,
      label: PRODUCT_IMMERSIVE_LABELS[PRODUCT_IMMERSIVE_TYPES.AI_TRY_ON],
      description: PRODUCT_IMMERSIVE_DESCRIPTIONS[PRODUCT_IMMERSIVE_TYPES.AI_TRY_ON],
      modelUrl: "",
      embedUrl: "",
      provider: normalizedProduct.aiTryOnProvider,
      endpoint: normalizedProduct.aiTryOnEndpoint,
    });
  }

  if (normalizedProduct.hasAR && normalizedProduct.realtimeUrl) {
    options.push({
      id: PRODUCT_IMMERSIVE_TYPES.AR,
      label: PRODUCT_IMMERSIVE_LABELS[PRODUCT_IMMERSIVE_TYPES.AR],
      description: PRODUCT_IMMERSIVE_DESCRIPTIONS[PRODUCT_IMMERSIVE_TYPES.AR],
      modelUrl: "",
      embedUrl: normalizedProduct.realtimeUrl,
      provider: normalizedProduct.realtimeProvider,
      endpoint: "",
    });
  }

  if (normalizedProduct.hasVirtualTryOn && normalizedProduct.realtimeUrl) {
    options.push({
      id: PRODUCT_IMMERSIVE_TYPES.VIRTUAL_TRY_ON,
      label: PRODUCT_IMMERSIVE_LABELS[PRODUCT_IMMERSIVE_TYPES.VIRTUAL_TRY_ON],
      description: PRODUCT_IMMERSIVE_DESCRIPTIONS[PRODUCT_IMMERSIVE_TYPES.VIRTUAL_TRY_ON],
      modelUrl: "",
      embedUrl: normalizedProduct.realtimeUrl,
      provider: normalizedProduct.realtimeProvider,
      endpoint: "",
    });
  }

  return options;
};

/**
 * @param {ProductImmersiveOption[]} options
 * @returns {ProductImmersiveOption|null}
 */
export const getDefaultProductImmersiveOption = (options = []) => {
  if (!Array.isArray(options) || !options.length) {
    return null;
  }

  const optionById = new Map(options.map((option) => [option.id, option]));

  return (
    optionById.get(PRODUCT_IMMERSIVE_TYPES.VIRTUAL_TRY_ON) ||
    optionById.get(PRODUCT_IMMERSIVE_TYPES.AR) ||
    optionById.get(PRODUCT_IMMERSIVE_TYPES.AI_TRY_ON) ||
    optionById.get(PRODUCT_IMMERSIVE_TYPES.THREE_D) ||
    options[0]
  );
};

export const hasProductImmersiveExperience = (product) =>
  getProductImmersiveOptions(product).length > 0;
