const { PrismaClient } = require("@prisma/client");
const { logAudit, getRequestIp, resolveAuditActor } = require("../utils/auditLogger");
const { resolveAssetArray, resolveAssetUrl } = require("../utils/assetUrls");
const notificationService = require('../services/notificationService');
const NT = require('../constants/notificationTypes');
const {
  deriveProductInventoryFields,
  getProductVariantRecords,
  hasOwn,
  normalizeArray,
  normalizeInteger,
  normalizeJson,
  normalizeNullableString,
  normalizeVariantRecords,
  uniqueOptions,
} = require("../services/productVariantService");
const {
  applyArWriteInvariants,
  deriveArPrimaryMode,
  inferWriteMode,
  normalizeArPrimaryModeInput,
  shouldRunArInvariant,
} = require("../utils/arProductWrite");

const prisma = new PrismaClient();

const PRODUCT_JSON_FIELDS = ["name", "description", "features", "careInstructions"];
const PRODUCT_ARRAY_FIELDS = ["images", "colors", "sizes", "tags", "materials"];
const PRODUCT_INTEGER_FIELDS = ["price", "compareAtPrice", "stock"];
const PRODUCT_BOOLEAN_FIELDS = ["has3DModel", "aiTryOnEnabled", "isActive", "isFeatured"];
const PRODUCT_NULLABLE_STRING_FIELDS = [
  "slug",
  "categoryId",
  "modelUrl",
  "aiTryOnProvider",
  "aiTryOnEndpoint",
  "realtimeProvider",
  "realtimeEmbedUrl",
  "realtimeLaunchUrl",
  "realtimeAssetId",
  "sku",
  "metaTitle",
  "metaDescription",
  "dressingRoomImage",
  "dressingRoomAssetType",
  "dressingRoomOverlayImage",
  "dressingRoomUpperImage",
  "dressingRoomLowerImage",
  "dressingRoomAccessoryImage",
  "dressingRoomLayer",
];
const PRODUCT_AR_BOOLEAN_FIELDS = ["has3DModel", "aiTryOnEnabled"];
const PRODUCT_AR_NULLABLE_STRING_FIELDS = [
  "modelUrl",
  "aiTryOnProvider",
  "aiTryOnEndpoint",
  "realtimeProvider",
  "realtimeEmbedUrl",
  "realtimeLaunchUrl",
  "realtimeAssetId",
];
const PRODUCT_AR_FIELDS = new Set([
  "arLevel",
  "arPrimaryMode",
  "realtimeMode",
  ...PRODUCT_AR_BOOLEAN_FIELDS,
  ...PRODUCT_AR_NULLABLE_STRING_FIELDS,
]);

const STAFF_PRODUCT_ROLES = new Set(["admin", "catalogue_manager", "ar_3d_developer"]);
const MANAGEMENT_ROLES = new Set(["admin", "catalogue_manager"]);
const ALLOWED_AR_LEVELS = new Set(["none", "basic", "advanced"]);
const ALLOWED_REALTIME_MODES = new Set(["none", "space", "virtual_try_on"]);
const ALLOWED_PRODUCT_STATUSES = new Set(["draft", "published", "archived"]);
const ALLOWED_DRESSING_ROOM_LAYERS = new Set([
  "dresses",
  "tops",
  "jackets",
  "bottoms",
  "shoes",
  "bags",
  "accessories",
]);
const ALLOWED_DRESSING_ROOM_ASSET_TYPES = new Set([
  "auto_fit_cutout",
  "aligned_full_stage_overlay",
  "multi_part_outfit",
]);
const SUGGESTION_LIMIT = 8;

const formatProductLabel = (name) => {
  if (typeof name === "string" && name.trim()) {
    return name.trim();
  }
  if (name && typeof name === "object") {
    const localized =
      name.en || name.fr || name.ar || Object.values(name).find((v) => typeof v === "string" && v.trim());
    if (typeof localized === "string" && localized.trim()) {
      return localized.trim();
    }
  }
  return "Product";
};

const OCCASION_KEYWORD_MAP = {
  work: ["work", "office", "corporate"],
  office: ["office", "work", "corporate"],
  corporate: ["corporate", "office", "work"],
  evening: ["evening", "party", "soiree"],
  party: ["party", "evening", "soiree"],
  soiree: ["soiree", "party", "evening"],
  eid: ["eid", "festive"],
  festive: ["festive", "eid"],
  valentine: ["valentine", "date"],
  spring: ["spring", "casual"],
  casual: ["casual", "spring"],
  wedding: ["wedding", "formal"],
  formal: ["formal", "wedding"],
};

const normalizeBoolean = (value) => {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value !== 0;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "yes", "on"].includes(normalized)) {
      return true;
    }
    if (["false", "0", "no", "off"].includes(normalized)) {
      return false;
    }
  }

  return Boolean(value);
};

const normalizeDressingRoomPosition = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const top = normalizeInteger(value.top, null);
  const left = normalizeInteger(value.left, null);
  const width = normalizeInteger(value.width, null);
  const height = normalizeInteger(value.height, null);
  const x = normalizeInteger(value.x, null);
  const y = normalizeInteger(value.y, null);

  const payload = {};
  if (top !== null) payload.top = Math.max(0, Math.min(top, 100));
  if (left !== null) payload.left = Math.max(0, Math.min(left, 100));
  if (width !== null) payload.width = Math.max(1, Math.min(width, 100));
  if (height !== null) payload.height = Math.max(1, Math.min(height, 100));
  if (x !== null) payload.x = Math.max(0, Math.min(x, 100));
  if (y !== null) payload.y = Math.max(0, Math.min(y, 100));

  return Object.keys(payload).length ? payload : null;
};

const parseQueryList = (value) => {
  if (Array.isArray(value)) {
    return [...new Set(value.flatMap((entry) => parseQueryList(entry)))];
  }

  if (value === null || value === undefined || value === "") {
    return [];
  }

  return [
    ...new Set(
      String(value)
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean)
    ),
  ];
};

const parseBooleanQuery = (value) => {
  const normalized = normalizeNullableString(value)?.trim().toLowerCase();

  if (!normalized) {
    return null;
  }

  if (["true", "1", "yes", "on"].includes(normalized)) {
    return true;
  }

  if (["false", "0", "no", "off"].includes(normalized)) {
    return false;
  }

  return null;
};

const toTitleCase = (value) =>
  String(value || "")
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");

const slugify = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const expandOccasionTerms = (values = []) =>
  [
    ...new Set(
      values.flatMap((value) => {
        const normalized = String(value || "").trim().toLowerCase();
        return OCCASION_KEYWORD_MAP[normalized] || [normalized];
      })
    ),
  ];

const localizeJsonText = (value, fallback = "") => {
  if (typeof value === "string") {
    return value;
  }

  if (value && typeof value === "object") {
    return value.en || value.fr || value.ar || Object.values(value).find(Boolean) || fallback;
  }

  return fallback;
};

const canViewAllStatuses = (req) => STAFF_PRODUCT_ROLES.has(req.user?.role);

const buildProductInclude = () => ({
  category: true,
  collections: {
    select: {
      id: true,
      name: true,
      slug: true,
      image: true,
    },
  },
  variantRecords: {
    orderBy: [{ size: "asc" }, { color: "asc" }, { createdAt: "asc" }],
  },
});

const serializeProduct = (product = {}) => {
  const variants = getProductVariantRecords(product);
  const inventory = deriveProductInventoryFields({
    variants,
    sizes: product.sizes,
    colors: product.colors,
    stock: product.stock,
  });

  return {
    ...product,
    arPrimaryMode: deriveArPrimaryMode(product),
    featuredOrder:
      product.featuredOrder === null || product.featuredOrder === undefined
        ? null
        : Number(product.featuredOrder) || 0,
    status: product.status || (product.isActive ? "published" : "archived"),
    metaTitle: normalizeNullableString(product.metaTitle),
    metaDescription: normalizeNullableString(product.metaDescription),
    images: resolveAssetArray(product.images),
    dressingRoomImage: resolveAssetUrl(product.dressingRoomImage),
    dressingRoomAssetType: normalizeNullableString(product.dressingRoomAssetType),
    dressingRoomOverlayImage: resolveAssetUrl(product.dressingRoomOverlayImage),
    dressingRoomUpperImage: resolveAssetUrl(product.dressingRoomUpperImage),
    dressingRoomLowerImage: resolveAssetUrl(product.dressingRoomLowerImage),
    dressingRoomAccessoryImage: resolveAssetUrl(product.dressingRoomAccessoryImage),
    dressingRoomLayer: normalizeNullableString(product.dressingRoomLayer),
    dressingRoomPosition:
      product.dressingRoomPosition && typeof product.dressingRoomPosition === "object"
        ? product.dressingRoomPosition
        : null,
    dressingRoomScale:
      product.dressingRoomScale === null || product.dressingRoomScale === undefined
        ? null
        : Number(product.dressingRoomScale),
    category: product.category
      ? {
          ...product.category,
          image: resolveAssetUrl(product.category.image),
        }
      : product.category,
    collections: Array.isArray(product.collections)
      ? product.collections.map((collection) => ({
          ...collection,
          image: resolveAssetUrl(collection.image),
        }))
      : product.collections,
    sizes: inventory.sizes,
    colors: inventory.colors,
    stock: inventory.stock,
    variants: variants.map((variant) => ({
      ...variant,
      images: resolveAssetArray(variant.images),
    })),
    variantRecords: variants.map((variant) => ({
      ...variant,
      images: resolveAssetArray(variant.images),
    })),
    variantCount: variants.length,
  };
};

const loadProductMetrics = async (productIds = []) => {
  if (!productIds.length) {
    return {
      popularityMap: new Map(),
      ratingMap: new Map(),
    };
  }

  const [salesGroups, reviewGroups] = await Promise.all([
    prisma.orderItem.groupBy({
      by: ["productId"],
      where: {
        productId: {
          in: productIds,
        },
      },
      _sum: {
        quantity: true,
      },
    }),
    prisma.review.groupBy({
      by: ["productId"],
      where: {
        productId: {
          in: productIds,
        },
        status: "approved",
      },
      _avg: {
        rating: true,
      },
      _count: {
        rating: true,
      },
    }),
  ]);

  const popularityMap = new Map();
  salesGroups.forEach((group) => {
    popularityMap.set(group.productId, group._sum.quantity || 0);
  });

  const ratingMap = new Map();
  reviewGroups.forEach((group) => {
    ratingMap.set(group.productId, {
      averageRating: Number(group._avg.rating || 0),
      ratingCount: group._count.rating || 0,
    });
  });

  return {
    popularityMap,
    ratingMap,
  };
};

const attachProductMetrics = async (products = []) => {
  const serializedProducts = products.map(serializeProduct);
  const productIds = serializedProducts.map((product) => product.id);
  const { popularityMap, ratingMap } = await loadProductMetrics(productIds);

  return serializedProducts.map((product) => {
    const rating = ratingMap.get(product.id) || {};
    return {
      ...product,
      popularityScore: popularityMap.get(product.id) || 0,
      averageRating: rating.averageRating || 0,
      ratingCount: rating.ratingCount || 0,
    };
  });
};

const buildProductsWhere = (query = {}, { includeUnpublished = false } = {}) => {
  const {
    category,
    minPrice,
    maxPrice,
    search,
    featured,
    collection,
    color,
    size,
    occasion,
    arAvailability,
    status,
  } = query;

  const where = {
    AND: [],
  };

  if (includeUnpublished) {
    const statuses = parseQueryList(status)
      .map((entry) => entry.toLowerCase())
      .filter((entry) => ALLOWED_PRODUCT_STATUSES.has(entry));

    if (statuses.length) {
      where.AND.push({
        status: {
          in: statuses,
        },
      });
    }
  } else {
    where.AND.push({
      status: "published",
    });
    where.AND.push({
      isActive: true,
    });
  }

  const categoryIds = parseQueryList(category);
  if (categoryIds.length) {
    where.AND.push({
      categoryId: {
        in: categoryIds,
      },
    });
  }

  const collectionIds = parseQueryList(collection);
  if (collectionIds.length) {
    where.AND.push({
      collections: {
        some: {
          id: {
            in: collectionIds,
          },
        },
      },
    });
  }

  if (minPrice || maxPrice) {
    const priceFilter = {};
    if (minPrice) {
      priceFilter.gte = Number.parseInt(minPrice, 10);
    }
    if (maxPrice) {
      priceFilter.lte = Number.parseInt(maxPrice, 10);
    }
    where.AND.push({ price: priceFilter });
  }

  const colors = parseQueryList(color);
  if (colors.length) {
    where.AND.push({
      OR: [
        {
          colors: {
            hasSome: colors,
          },
        },
        {
          variantRecords: {
            some: {
              color: {
                in: colors,
              },
            },
          },
        },
      ],
    });
  }

  const sizes = parseQueryList(size);
  if (sizes.length) {
    where.AND.push({
      OR: [
        {
          sizes: {
            hasSome: sizes,
          },
        },
        {
          variantRecords: {
            some: {
              size: {
                in: sizes,
              },
            },
          },
        },
      ],
    });
  }

  const arAvailabilityFilter = parseBooleanQuery(arAvailability);
  if (arAvailabilityFilter === true) {
    where.AND.push({
      arLevel: {
        not: "none",
      },
    });
  } else if (arAvailabilityFilter === false) {
    where.AND.push({
      arLevel: "none",
    });
  }

  const occasionTerms = expandOccasionTerms(parseQueryList(occasion));
  if (occasionTerms.length) {
    where.AND.push({
      OR: [
        {
          tags: {
            hasSome: occasionTerms,
          },
        },
        {
          collections: {
            some: {
              OR: occasionTerms.flatMap((term) => [
                { name: { path: ["en"], string_contains: term } },
                { name: { path: ["ar"], string_contains: term } },
                { name: { path: ["fr"], string_contains: term } },
              ]),
            },
          },
        },
      ],
    });
  }

  if (search) {
    const trimmedSearch = String(search).trim();
    const searchLower = trimmedSearch.toLowerCase();
    const searchCandidates = [...new Set([trimmedSearch, searchLower, toTitleCase(trimmedSearch)])].filter(Boolean);

    where.AND.push({
      OR: [
        { name: { path: ["en"], string_contains: trimmedSearch } },
        { name: { path: ["ar"], string_contains: trimmedSearch } },
        { name: { path: ["fr"], string_contains: trimmedSearch } },
        { description: { path: ["en"], string_contains: trimmedSearch } },
        { description: { path: ["ar"], string_contains: trimmedSearch } },
        { description: { path: ["fr"], string_contains: trimmedSearch } },
        { metaTitle: { contains: trimmedSearch, mode: "insensitive" } },
        { metaDescription: { contains: trimmedSearch, mode: "insensitive" } },
        { tags: { has: searchLower } },
        ...searchCandidates.map((candidate) => ({
          colors: { has: candidate },
        })),
        {
          variantRecords: {
            some: {
              OR: [
                { sku: { contains: trimmedSearch, mode: "insensitive" } },
                { size: { equals: trimmedSearch, mode: "insensitive" } },
                { color: { equals: trimmedSearch, mode: "insensitive" } },
              ],
            },
          },
        },
        {
          category: {
            is: {
              OR: [
                { name: { path: ["en"], string_contains: trimmedSearch } },
                { name: { path: ["ar"], string_contains: trimmedSearch } },
                { name: { path: ["fr"], string_contains: trimmedSearch } },
              ],
            },
          },
        },
        {
          collections: {
            some: {
              OR: [
                { name: { path: ["en"], string_contains: trimmedSearch } },
                { name: { path: ["ar"], string_contains: trimmedSearch } },
                { name: { path: ["fr"], string_contains: trimmedSearch } },
              ],
            },
          },
        },
      ],
    });
  }

  if (featured === "true") {
    where.AND.push({
      isFeatured: true,
    });
  }

  if (!where.AND.length) {
    delete where.AND;
  }

  return where;
};

const sortProductsByMetric = (products = [], sort = "date") => {
  const sortedProducts = [...products];

  switch (sort) {
    case "price_asc":
      sortedProducts.sort((left, right) => left.price - right.price);
      break;
    case "price_desc":
      sortedProducts.sort((left, right) => right.price - left.price);
      break;
    case "rating":
      sortedProducts.sort((left, right) => {
        if ((right.averageRating || 0) !== (left.averageRating || 0)) {
          return (right.averageRating || 0) - (left.averageRating || 0);
        }
        if ((right.ratingCount || 0) !== (left.ratingCount || 0)) {
          return (right.ratingCount || 0) - (left.ratingCount || 0);
        }
        return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
      });
      break;
    case "popularity":
      sortedProducts.sort((left, right) => {
        if ((right.popularityScore || 0) !== (left.popularityScore || 0)) {
          return (right.popularityScore || 0) - (left.popularityScore || 0);
        }
        return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
      });
      break;
    case "name":
      sortedProducts.sort((left, right) => localizeJsonText(left.name).localeCompare(localizeJsonText(right.name)));
      break;
    case "date":
    case "newest":
    default:
      sortedProducts.sort(
        (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
      );
      break;
  }

  return sortedProducts;
};

const buildArContentPayload = (payload = {}, { isCreate = false } = {}) => {
  const data = {};
  const arPrimaryModeFromPayload = normalizeArPrimaryModeInput(
    hasOwn(payload, "arPrimaryMode") ? payload.arPrimaryMode : null
  );

  PRODUCT_AR_BOOLEAN_FIELDS.forEach((field) => {
    if (isCreate || hasOwn(payload, field)) {
      data[field] = normalizeBoolean(payload[field]);
    }
  });

  PRODUCT_AR_NULLABLE_STRING_FIELDS.forEach((field) => {
    if (isCreate || hasOwn(payload, field)) {
      data[field] = normalizeNullableString(payload[field]);
    }
  });

  if (isCreate || hasOwn(payload, "arLevel")) {
    const arLevel = normalizeNullableString(payload.arLevel) || "none";
    const normalized = ALLOWED_AR_LEVELS.has(arLevel) ? arLevel : "none";
    data.arLevel = normalized;
  }

  if (isCreate || hasOwn(payload, "realtimeMode")) {
    const realtimeMode = normalizeNullableString(payload.realtimeMode) || "none";
    data.realtimeMode = ALLOWED_REALTIME_MODES.has(realtimeMode) ? realtimeMode : "none";
  }

  if (isCreate) {
    data.arLevel = data.arLevel || "none";
    data.has3DModel = data.has3DModel || false;
    data.aiTryOnEnabled = data.aiTryOnEnabled || false;
    data.realtimeMode = data.realtimeMode || "none";
  }

  if (shouldRunArInvariant({ payload, isCreate })) {
    const mode = inferWriteMode({
      arPrimaryModeFromPayload: arPrimaryModeFromPayload,
      data,
    });
    applyArWriteInvariants(data, mode);
  } else if (data.realtimeMode === "none") {
    data.realtimeProvider = null;
    data.realtimeEmbedUrl = null;
    data.realtimeLaunchUrl = null;
    data.realtimeAssetId = null;
  }

  return data;
};

const stripArFields = (payload = {}) =>
  Object.fromEntries(Object.entries(payload).filter(([key]) => !PRODUCT_AR_FIELDS.has(key)));

const buildProductMutation = (payload = {}, { isCreate = false, userRole = null } = {}) => {
  const data = {};
  const sourcePayload = userRole === "catalogue_manager" ? stripArFields(payload) : payload;

  PRODUCT_JSON_FIELDS.forEach((field) => {
    if (isCreate || hasOwn(sourcePayload, field)) {
      const normalized = normalizeJson(sourcePayload[field]);
      if (normalized !== undefined) {
        data[field] = normalized;
      }
    }
  });

  PRODUCT_ARRAY_FIELDS.forEach((field) => {
    if (isCreate || hasOwn(sourcePayload, field)) {
      data[field] = normalizeArray(sourcePayload[field]);
    }
  });

  PRODUCT_INTEGER_FIELDS.forEach((field) => {
    if (isCreate || hasOwn(sourcePayload, field)) {
      const normalized = normalizeInteger(sourcePayload[field], null);
      data[field] = field === "compareAtPrice" ? normalized : normalized ?? 0;
    }
  });

  PRODUCT_BOOLEAN_FIELDS.forEach((field) => {
    if (isCreate || hasOwn(sourcePayload, field)) {
      data[field] = normalizeBoolean(sourcePayload[field]);
    }
  });

  PRODUCT_NULLABLE_STRING_FIELDS.forEach((field) => {
    if (isCreate || hasOwn(sourcePayload, field)) {
      data[field] = normalizeNullableString(sourcePayload[field]);
    }
  });

  if (isCreate || hasOwn(sourcePayload, "dressingRoomLayer")) {
    const normalizedLayer = normalizeNullableString(sourcePayload.dressingRoomLayer)?.toLowerCase() || null;
    data.dressingRoomLayer = normalizedLayer && ALLOWED_DRESSING_ROOM_LAYERS.has(normalizedLayer) ? normalizedLayer : null;
  }

  if (isCreate || hasOwn(sourcePayload, "dressingRoomAssetType")) {
    const normalizedAssetType =
      normalizeNullableString(sourcePayload.dressingRoomAssetType)?.toLowerCase() || null;
    data.dressingRoomAssetType =
      normalizedAssetType && ALLOWED_DRESSING_ROOM_ASSET_TYPES.has(normalizedAssetType)
        ? normalizedAssetType
        : null;
  }

  if (isCreate || hasOwn(sourcePayload, "dressingRoomPosition")) {
    data.dressingRoomPosition = normalizeDressingRoomPosition(sourcePayload.dressingRoomPosition);
  }

  if (isCreate || hasOwn(sourcePayload, "dressingRoomScale")) {
    const rawScale = sourcePayload.dressingRoomScale;
    const numericScale =
      rawScale === null || rawScale === undefined || rawScale === ""
        ? null
        : Number(rawScale);
    data.dressingRoomScale =
      Number.isFinite(numericScale) && numericScale > 0
        ? Math.max(0.2, Math.min(numericScale, 5))
        : null;
  }

  if (isCreate || hasOwn(sourcePayload, "status")) {
    const nextStatus = String(sourcePayload.status || "").trim().toLowerCase();
    data.status = ALLOWED_PRODUCT_STATUSES.has(nextStatus) ? nextStatus : "published";
  }

  Object.assign(data, buildArContentPayload(sourcePayload, { isCreate }));

  const variantsProvided = isCreate || hasOwn(sourcePayload, "variants");
  const normalizedVariants = variantsProvided
    ? normalizeVariantRecords(sourcePayload.variants, data.price ?? normalizeInteger(payload.price, 0))
    : null;

  if (variantsProvided) {
    const inventory = deriveProductInventoryFields({
      variants: normalizedVariants,
      sizes: sourcePayload.sizes,
      colors: sourcePayload.colors,
      stock: sourcePayload.stock,
    });
    data.sizes = inventory.sizes;
    data.colors = inventory.colors;
    data.stock = inventory.stock;
    data.variants = normalizedVariants.length ? normalizedVariants : null;
  }

  if (data.status === "archived") {
    data.isActive = false;
  } else if (isCreate && !hasOwn(sourcePayload, "isActive")) {
    data.isActive = true;
  } else if ((isCreate || hasOwn(sourcePayload, "status")) && !hasOwn(sourcePayload, "isActive")) {
    data.isActive = true;
  }

  if (isCreate) {
    data.name = data.name || { en: "Unnamed Product" };
    data.slug = data.slug || slugify(localizeJsonText(data.name, "product")) || `product-${Date.now()}`;
    data.description = data.description || { en: "" };
    data.price = data.price ?? 0;
    data.images = data.images || [];
    data.colors = data.colors || [];
    data.sizes = data.sizes || [];
    data.stock = data.stock ?? 0;
    data.materials = data.materials || [];
    data.tags = data.tags || [];
    data.status = data.status || "published";
    data.arLevel = data.arLevel || "none";
    data.has3DModel = data.has3DModel || false;
    data.aiTryOnEnabled = data.aiTryOnEnabled || false;
    data.isFeatured = data.isFeatured || false;
    data.realtimeMode = data.realtimeMode || "none";
  }

  const collectionIds = normalizeArray(sourcePayload.collectionIds);

  return {
    data,
    collectionIds: collectionIds || [],
    variants: normalizedVariants || [],
    variantsProvided,
  };
};

const mapVariantWriteInput = (variant) => ({
  sku: variant.sku,
  price: variant.price,
  stock: variant.stock,
  size: variant.size,
  color: variant.color,
  images: variant.images,
  attributes: variant.attributes,
});

const buildVariantCreateOperations = (variants = []) => ({
  create: variants.map(mapVariantWriteInput),
});

const buildVariantUpdateOperations = (variants = []) => ({
  deleteMany: {},
  create: variants.map(mapVariantWriteInput),
});

const jsonValue = (value) => {
  const normalized = value === undefined || value === null ? "" : String(value);
  return `"${normalized.replace(/"/g, '""')}"`;
};

const parseCsvLine = (line) => {
  const values = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    const nextCharacter = line[index + 1];

    if (character === '"') {
      if (inQuotes && nextCharacter === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (character === "," && !inQuotes) {
      values.push(current);
      current = "";
      continue;
    }

    current += character;
  }

  values.push(current);
  return values.map((value) => value.trim());
};

const groupImportedProductRows = (rows = []) => {
  const grouped = new Map();

  rows.forEach((row, rowIndex) => {
    const nameEn = row.name_en || row.name || row.title || "";
    const slug = slugify(row.slug || nameEn || `product-${rowIndex + 1}`) || `product-${Date.now()}-${rowIndex + 1}`;
    const key = row.id || slug;

    if (!grouped.has(key)) {
      grouped.set(key, {
        slug,
        name: {
          en: row.name_en || nameEn || "",
          ar: row.name_ar || "",
          fr: row.name_fr || "",
        },
        description: {
          en: row.description_en || row.description || "",
          ar: row.description_ar || "",
          fr: row.description_fr || "",
        },
        price: normalizeInteger(row.price, 0),
        compareAtPrice:
          row.compareAtPrice !== undefined && row.compareAtPrice !== null && row.compareAtPrice !== ""
            ? normalizeInteger(row.compareAtPrice, null)
            : null,
        stock: normalizeInteger(row.stock, 0),
        categoryId: normalizeNullableString(row.categoryId),
        images: normalizeArray(row.images),
        sizes: normalizeArray(row.sizes),
        colors: normalizeArray(row.colors),
        isFeatured: normalizeBoolean(row.isFeatured),
        status: String(row.status || "published").trim().toLowerCase(),
        metaTitle: normalizeNullableString(row.metaTitle),
        metaDescription: normalizeNullableString(row.metaDescription),
        variants: [],
      });
    }

    const product = grouped.get(key);

    const variantPayload = {
      sku: row.variantSku || row.sku || null,
      price: row.variantPrice,
      stock: row.variantStock,
      size: row.variantSize,
      color: row.variantColor,
      images: normalizeArray(row.variantImages),
      attributes: normalizeJson(row.variantAttributes) || {},
    };

    if (variantPayload.sku || variantPayload.size || variantPayload.color || variantPayload.images.length) {
      product.variants.push(variantPayload);
    }
  });

  return [...grouped.values()];
};

const parseImportedProducts = ({ format, contents }) => {
  const normalizedFormat = String(format || "").trim().toLowerCase();
  const fileContents = String(contents || "").trim();

  if (!fileContents) {
    throw new Error("Import file is empty.");
  }

  if (normalizedFormat === "json") {
    const parsed = JSON.parse(fileContents);
    const productList = Array.isArray(parsed) ? parsed : Array.isArray(parsed.products) ? parsed.products : [];
    return groupImportedProductRows(productList);
  }

  const lines = fileContents
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error("CSV file must include a header row and at least one product row.");
  }

  const headers = parseCsvLine(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || "";
    });
    return row;
  });

  return groupImportedProductRows(rows);
};

const getProducts = async (req, res) => {
  try {
    const { page = 1, limit = 20, sort = "newest" } = req.query;
    const skip = (Number.parseInt(page, 10) - 1) * Number.parseInt(limit, 10);
    const take = Number.parseInt(limit, 10);
    const includeUnpublished = canViewAllStatuses(req);
    const where = buildProductsWhere(req.query, { includeUnpublished });
    const sortMode = String(sort || "newest").trim().toLowerCase();
    let products = [];
    let total = 0;

    if (["popularity", "rating"].includes(sortMode)) {
      const allMatchingProducts = await prisma.product.findMany({
        where,
        include: buildProductInclude(),
      });
      const productsWithMetrics = await attachProductMetrics(allMatchingProducts);
      const sortedProducts = sortProductsByMetric(productsWithMetrics, sortMode);
      total = sortedProducts.length;
      products = sortedProducts.slice(skip, skip + take);
    } else {
      let orderBy = { createdAt: "desc" };

      switch (sortMode) {
        case "price_asc":
          orderBy = { price: "asc" };
          break;
        case "price_desc":
          orderBy = { price: "desc" };
          break;
        case "name":
          orderBy = { slug: "asc" };
          break;
        case "date":
        case "newest":
        default:
          orderBy = { createdAt: "desc" };
          break;
      }

      const [productRows, productCount] = await Promise.all([
        prisma.product.findMany({
          where,
          skip,
          take,
          orderBy,
          include: buildProductInclude(),
        }),
        prisma.product.count({ where }),
      ]);

      products = await attachProductMetrics(productRows);
      total = productCount;
    }

    res.json({
      data: products,
      pagination: {
        page: Number.parseInt(page, 10),
        limit: take,
        total,
        totalPages: Math.ceil(total / take),
      },
    });
  } catch (error) {
    console.error("Get products error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const getBestSellerProducts = async (req, res) => {
  try {
    const requestedLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isFinite(requestedLimit) ? Math.max(1, Math.min(requestedLimit, 24)) : 6;

    const groupedSales = await prisma.orderItem.groupBy({
      by: ["productId"],
      where: {
        product: {
          status: "published",
          isActive: true,
        },
      },
      _sum: {
        quantity: true,
      },
      orderBy: {
        _sum: {
          quantity: "desc",
        },
      },
      take: limit,
    });

    const orderedProductIds = groupedSales.map((entry) => entry.productId);

    if (!orderedProductIds.length) {
      const fallbackProducts = await prisma.product.findMany({
        where: {
          status: "published",
          isActive: true,
        },
        include: buildProductInclude(),
        take: limit,
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      });

      return res.json(await attachProductMetrics(fallbackProducts));
    }

    const products = await prisma.product.findMany({
      where: {
        id: {
          in: orderedProductIds,
        },
        status: "published",
        isActive: true,
      },
      include: buildProductInclude(),
    });

    const productsWithMetrics = await attachProductMetrics(products);
    const salesByProductId = new Map(groupedSales.map((entry) => [entry.productId, entry._sum.quantity || 0]));

    const orderedProducts = productsWithMetrics
      .map((product) => ({
        ...product,
        popularityScore: salesByProductId.get(product.id) || product.popularityScore || 0,
      }))
      .sort((left, right) => (salesByProductId.get(right.id) || 0) - (salesByProductId.get(left.id) || 0));

    res.json(orderedProducts);
  } catch (error) {
    console.error("Get best seller products error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const getProductSuggestions = async (req, res) => {
  try {
    const query = String(req.query.q || "").trim();

    if (!query) {
      return res.json([]);
    }

    const normalizedQuery = query.toLowerCase();
    const [products, categories, activeProducts] = await Promise.all([
      prisma.product.findMany({
        where: {
          status: "published",
          isActive: true,
          OR: [
            { name: { path: ["en"], string_contains: query } },
            { name: { path: ["ar"], string_contains: query } },
            { name: { path: ["fr"], string_contains: query } },
            { description: { path: ["en"], string_contains: query } },
            { description: { path: ["ar"], string_contains: query } },
            { description: { path: ["fr"], string_contains: query } },
            { tags: { has: normalizedQuery } },
            { metaTitle: { contains: query, mode: "insensitive" } },
            { metaDescription: { contains: query, mode: "insensitive" } },
            {
              variantRecords: {
                some: {
                  OR: [
                    { sku: { contains: query, mode: "insensitive" } },
                    { size: { equals: query, mode: "insensitive" } },
                    { color: { equals: query, mode: "insensitive" } },
                  ],
                },
              },
            },
          ],
        },
        select: {
          id: true,
          slug: true,
          name: true,
        },
        take: SUGGESTION_LIMIT,
      }),
      prisma.category.findMany({
        where: {
          OR: [
            { name: { path: ["en"], string_contains: query } },
            { name: { path: ["ar"], string_contains: query } },
            { name: { path: ["fr"], string_contains: query } },
          ],
        },
        select: {
          id: true,
          name: true,
        },
        take: SUGGESTION_LIMIT,
      }),
      prisma.product.findMany({
        where: {
          status: "published",
          isActive: true,
        },
        select: {
          colors: true,
          tags: true,
          variantRecords: {
            select: {
              color: true,
            },
          },
        },
        take: 200,
      }),
    ]);

    const suggestions = [];
    const seenKeys = new Set();
    const pushSuggestion = (suggestion) => {
      const uniqueKey = `${suggestion.type}:${suggestion.value}`;
      if (seenKeys.has(uniqueKey) || suggestions.length >= SUGGESTION_LIMIT) {
        return;
      }
      seenKeys.add(uniqueKey);
      suggestions.push(suggestion);
    };

    products.forEach((product) => {
      const localizedName = localizeJsonText(product.name, "Product");
      pushSuggestion({
        type: "product",
        id: product.id,
        slug: product.slug,
        label: localizedName,
        value: localizedName,
      });
    });

    categories.forEach((category) => {
      const localizedName = localizeJsonText(category.name, "Category");
      pushSuggestion({
        type: "category",
        id: category.id,
        label: localizedName,
        value: localizedName,
      });
    });

    const colorSet = new Set();
    const occasionSet = new Set();

    activeProducts.forEach((product) => {
      [...(product.colors || []), ...(product.variantRecords || []).map((variant) => variant.color)]
        .map((color) => String(color || "").trim())
        .filter(Boolean)
        .forEach((colorValue) => {
          if (colorValue.toLowerCase().includes(normalizedQuery)) {
            colorSet.add(colorValue);
          }
        });

      (product.tags || []).forEach((tag) => {
        const normalizedTag = String(tag || "").trim();
        if (normalizedTag && normalizedTag.toLowerCase().includes(normalizedQuery)) {
          occasionSet.add(normalizedTag);
        }
      });
    });

    [...colorSet]
      .sort((left, right) => left.localeCompare(right))
      .slice(0, SUGGESTION_LIMIT)
      .forEach((colorValue) => {
        pushSuggestion({
          type: "color",
          label: colorValue,
          value: colorValue,
        });
      });

    [...occasionSet]
      .sort((left, right) => left.localeCompare(right))
      .slice(0, SUGGESTION_LIMIT)
      .forEach((occasionValue) => {
        pushSuggestion({
          type: "occasion",
          label: occasionValue,
          value: occasionValue,
        });
      });

    res.json(suggestions);
  } catch (error) {
    console.error("Get product suggestions error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const getProductBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    let product = await prisma.product.findUnique({
      where: { slug },
      include: buildProductInclude(),
    });

    if (!product) {
      product = await prisma.product.findUnique({
        where: { id: slug },
        include: buildProductInclude(),
      });
    }

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    if (!canViewAllStatuses(req) && (product.status !== "published" || !product.isActive)) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.json(serializeProduct(product));
  } catch (error) {
    console.error("Get product error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const getFeaturedProducts = async (req, res) => {
  try {
    const limit = Math.max(1, Number.parseInt(req.query?.limit, 10) || 10);
    const products = await prisma.product.findMany({
      where: {
        status: "published",
        isActive: true,
        isFeatured: true,
      },
      include: buildProductInclude(),
    });
    const sortedProducts = [...products].sort((left, right) => {
      const leftOrder = left.featuredOrder == null ? Number.MAX_SAFE_INTEGER : left.featuredOrder;
      const rightOrder = right.featuredOrder == null ? Number.MAX_SAFE_INTEGER : right.featuredOrder;

      if (leftOrder !== rightOrder) {
        return leftOrder - rightOrder;
      }

      return new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
    });

    res.json(await attachProductMetrics(sortedProducts.slice(0, limit)));
  } catch (error) {
    console.error("Get featured products error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const createProduct = async (req, res) => {
  try {
    const actor = await resolveAuditActor(req);
    const mutation = buildProductMutation(req.body, {
      isCreate: true,
      userRole: req.user?.role || null,
    });

    const product = await prisma.product.create({
      data: {
        ...mutation.data,
        ...(mutation.variantsProvided ? { variantRecords: buildVariantCreateOperations(mutation.variants) } : {}),
      },
      include: buildProductInclude(),
    });

    if (mutation.collectionIds?.length) {
      await prisma.product.update({
        where: { id: product.id },
        data: {
          collections: {
            connect: mutation.collectionIds.map(id => ({ id })),
          },
        },
      });
    }

    const responseProduct = serializeProduct(product);

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: "CREATE_PRODUCT",
      entityType: "product",
      entityId: product.id,
      details: {
        name: product.name,
        slug: product.slug,
        price: product.price,
        status: product.status,
        variantCount: responseProduct.variantCount,
        arLevel: product.arLevel,
      },
      ipAddress: getRequestIp(req),
    });

    res.status(201).json(responseProduct);
  } catch (error) {
    console.error("Create product error:", error);
    res.status(500).json({ error: `Failed to create product: ${error.message}` });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const actor = await resolveAuditActor(req);
    const mutation = buildProductMutation(req.body, {
      userRole: req.user?.role || null,
    });

    if (!mutation.variantsProvided && Object.keys(mutation.data).length === 0) {
      return res.status(400).json({ error: "No valid product fields were provided for update" });
    }

    const previousProduct = await prisma.product.findUnique({
      where: { id },
      include: buildProductInclude(),
    });

    if (!previousProduct) {
      return res.status(404).json({ error: "Product not found" });
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...mutation.data,
        ...(mutation.variantsProvided ? { variantRecords: buildVariantUpdateOperations(mutation.variants) } : {}),
      },
      include: buildProductInclude(),
    });

    if (mutation.collectionIds !== undefined) {
      await prisma.product.update({
        where: { id },
        data: {
          collections: {
            set: mutation.collectionIds.map(id => ({ id })),
          },
        },
      });
    }

    const responseProduct = serializeProduct(product);

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: "UPDATE_PRODUCT",
      entityType: "product",
      entityId: product.id,
      details: {
        slug: product.slug,
        changedFields: [
          ...Object.keys(mutation.data),
          ...(mutation.variantsProvided ? ["variants"] : []),
        ],
        before: {
          price: previousProduct.price,
          stock: previousProduct.stock,
          status: previousProduct.status,
          variantCount: getProductVariantRecords(previousProduct).length,
          arLevel: previousProduct.arLevel,
          realtimeMode: previousProduct.realtimeMode,
        },
        after: {
          price: product.price,
          stock: responseProduct.stock,
          status: product.status,
          variantCount: responseProduct.variantCount,
          arLevel: product.arLevel,
          realtimeMode: product.realtimeMode,
        },
      },
      ipAddress: getRequestIp(req),
    });

    const productName = formatProductLabel(product.name);
    const currentStock = responseProduct.stock || 0;

    if (currentStock > 0 && currentStock <= 5) {
      await notificationService.notifyRole(
        'catalogue_manager',
        NT.LOW_STOCK,
        'Low Stock Alert',
        `Product "${productName}" has only ${currentStock} units left`,
        { productId: product.id, stock: currentStock }
      );
    }

    if (currentStock === 0 && previousProduct.stock > 0) {
      await notificationService.notifyRole(
        'catalogue_manager',
        NT.OUT_OF_STOCK,
        'Out of Stock',
        `Product "${productName}" is now out of stock`,
        { productId: product.id }
      );
    }

    res.json(responseProduct);
  } catch (error) {
    console.error("Update product error:", error);
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Product not found" });
    }
    res.status(500).json({ error: `Failed to update product: ${error.message}` });
  }
};

const updateProductArContent = async (req, res) => {
  try {
    const { id } = req.params;
    const actor = await resolveAuditActor(req);
    const productData = buildArContentPayload(req.body);

    if (Object.keys(productData).length === 0) {
      return res.status(400).json({ error: "No valid AR fields were provided for update" });
    }

    const product = await prisma.product.update({
      where: { id },
      data: productData,
      include: buildProductInclude(),
    });

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: "UPDATE_PRODUCT_AR",
      entityType: "product",
      entityId: product.id,
      details: {
        slug: product.slug,
        changedFields: Object.keys(productData),
        arLevel: product.arLevel,
        realtimeMode: product.realtimeMode,
      },
      ipAddress: getRequestIp(req),
    });

    res.json(serializeProduct(product));
  } catch (error) {
    console.error("Update product AR content error:", error);
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Product not found" });
    }
    res.status(500).json({ error: `Failed to update product AR content: ${error.message}` });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const actor = await resolveAuditActor(req);

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            orderItems: true,
          },
        },
      },
    });

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    let responsePayload;

    if (product._count.orderItems > 0) {
      const archivedProduct = await prisma.product.update({
        where: { id },
        data: {
          isActive: false,
          status: "archived",
          stock: 0,
          variantRecords: {
            updateMany: {
              where: {},
              data: {
                stock: 0,
              },
            },
          },
        },
        include: buildProductInclude(),
      });

      await logAudit({
        userId: actor.userId,
        userEmail: actor.userEmail,
        action: "DELETE_PRODUCT",
        entityType: "product",
        entityId: product.id,
        details: {
          slug: product.slug,
          name: product.name,
          price: product.price,
          status: "archived",
          archivedInsteadOfDeleted: true,
          previousStock: product.stock,
          orderItemCount: product._count.orderItems,
        },
        ipAddress: getRequestIp(req),
      });

      responsePayload = {
        message: "Product archived successfully because it has order history",
        softDeleted: true,
        data: serializeProduct(archivedProduct),
      };
    } else {
      await prisma.product.delete({
        where: { id },
      });

      await logAudit({
        userId: actor.userId,
        userEmail: actor.userEmail,
        action: "DELETE_PRODUCT",
        entityType: "product",
        entityId: product.id,
        details: {
          slug: product.slug,
          name: product.name,
          price: product.price,
          archivedInsteadOfDeleted: false,
        },
        ipAddress: getRequestIp(req),
      });

      responsePayload = { message: "Product deleted successfully", softDeleted: false };
    }

    res.json(responsePayload);
  } catch (error) {
    console.error("Delete product error:", error);
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Product not found" });
    }
    res.status(500).json({ error: `Failed to delete product: ${error.message}` });
  }
};

const exportProducts = async (req, res) => {
  try {
    const format = String(req.query.format || "csv").trim().toLowerCase();
    const products = await prisma.product.findMany({
      include: buildProductInclude(),
      orderBy: [{ createdAt: "desc" }],
    });
    const serializedProducts = products.map(serializeProduct);

    if (format === "json") {
      return res.json({ data: serializedProducts });
    }

    const headers = [
      "id",
      "slug",
      "status",
      "name_en",
      "name_ar",
      "name_fr",
      "description_en",
      "description_ar",
      "description_fr",
      "price",
      "compareAtPrice",
      "stock",
      "categoryId",
      "images",
      "sizes",
      "colors",
      "isFeatured",
      "metaTitle",
      "metaDescription",
      "variantSku",
      "variantPrice",
      "variantStock",
      "variantSize",
      "variantColor",
      "variantImages",
      "variantAttributes",
    ];

    const rows = serializedProducts.flatMap((product) => {
      const baseRow = [
        product.id,
        product.slug,
        product.status,
        product.name?.en || "",
        product.name?.ar || "",
        product.name?.fr || "",
        product.description?.en || "",
        product.description?.ar || "",
        product.description?.fr || "",
        product.price,
        product.compareAtPrice || "",
        product.stock,
        product.categoryId || "",
        (product.images || []).join(";"),
        (product.sizes || []).join(";"),
        (product.colors || []).join(";"),
        product.isFeatured ? "true" : "false",
        product.metaTitle || "",
        product.metaDescription || "",
      ];

      if (!product.variants?.length) {
        return [[...baseRow, "", "", "", "", "", "", ""]];
      }

      return product.variants.map((variant) => [
        ...baseRow,
        variant.sku || "",
        variant.price ?? "",
        variant.stock ?? "",
        variant.size || "",
        variant.color || "",
        (variant.images || []).join(";"),
        JSON.stringify(variant.attributes || {}),
      ]);
    });

    const csvContent = [headers.map(jsonValue).join(","), ...rows.map((row) => row.map(jsonValue).join(","))].join("\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="products_export_${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csvContent);
  } catch (error) {
    console.error("Export products error:", error);
    res.status(500).json({ error: "Failed to export products" });
  }
};

const importProducts = async (req, res) => {
  try {
    const { format = "csv", contents } = req.body;
    const actor = await resolveAuditActor(req);
    const importedProducts = parseImportedProducts({ format, contents });

    if (!importedProducts.length) {
      return res.status(400).json({ error: "No valid products were found in the import file." });
    }

    const results = {
      created: 0,
      updated: 0,
      imported: 0,
    };

    for (const importedProduct of importedProducts) {
      const mutation = buildProductMutation(importedProduct, {
        isCreate: true,
        userRole: req.user?.role || null,
      });

      const existingProduct = await prisma.product.findUnique({
        where: { slug: mutation.data.slug },
      });

      if (existingProduct) {
        await prisma.product.update({
          where: { id: existingProduct.id },
          data: {
            ...mutation.data,
            variantRecords: buildVariantUpdateOperations(mutation.variants),
          },
        });
        results.updated += 1;
      } else {
        await prisma.product.create({
          data: {
            ...mutation.data,
            variantRecords: buildVariantCreateOperations(mutation.variants),
          },
        });
        results.created += 1;
      }

      results.imported += 1;
    }

    await logAudit({
      userId: actor.userId,
      userEmail: actor.userEmail,
      action: "IMPORT_PRODUCTS",
      entityType: "product",
      details: {
        ...results,
        format: String(format || "csv").toLowerCase(),
      },
      ipAddress: getRequestIp(req),
    });

    res.json({
      message: `Imported ${results.imported} product(s).`,
      ...results,
    });
  } catch (error) {
    console.error("Import products error:", error);
    res.status(500).json({ error: error.message || "Failed to import products" });
  }
};

module.exports = {
  createProduct,
  deleteProduct,
  exportProducts,
  getBestSellerProducts,
  getFeaturedProducts,
  getProductBySlug,
  getProducts,
  getProductSuggestions,
  importProducts,
  updateProduct,
  updateProductArContent,
};
