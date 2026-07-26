const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

const normalizeString = (value) => {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
};

const normalizeNullableString = (value) => {
  const normalized = normalizeString(value);
  return normalized || null;
};

const normalizeInteger = (value, fallback = 0) => {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const normalizeArray = (value) => {
  if (Array.isArray(value)) {
    return value.map((entry) => normalizeString(entry)).filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(/[;,]/)
      .map((entry) => normalizeString(entry))
      .filter(Boolean);
  }

  return [];
};

const normalizeJson = (value) => {
  if (typeof value !== "string") {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch (error) {
    return value;
  }
};

const normalizeOptionValue = (value) => normalizeString(value).toLowerCase();

const optionEquals = (left, right) => normalizeOptionValue(left) === normalizeOptionValue(right);

const uniqueOptions = (values = []) =>
  [...new Set(values.map((value) => normalizeString(value)).filter(Boolean))];

const extractLegacyVariantEntries = (variantsValue) => {
  const normalizedValue = normalizeJson(variantsValue);

  if (Array.isArray(normalizedValue)) {
    return normalizedValue.filter((entry) => entry && typeof entry === "object");
  }

  if (normalizedValue && typeof normalizedValue === "object") {
    const candidates = [
      normalizedValue.variants,
      normalizedValue.items,
      normalizedValue.options,
      normalizedValue.data,
    ];

    for (const candidate of candidates) {
      if (Array.isArray(candidate)) {
        return candidate.filter((entry) => entry && typeof entry === "object");
      }
    }
  }

  return [];
};

const normalizeVariantRecord = (variant = {}, fallbackPrice = 0) => {
  const normalizedVariant = {
    id: normalizeNullableString(variant.id),
    sku: normalizeNullableString(variant.sku),
    price:
      variant.price === null || variant.price === undefined || variant.price === ""
        ? null
        : normalizeInteger(variant.price, fallbackPrice),
    stock: Math.max(0, normalizeInteger(variant.stock, 0)),
    size: normalizeNullableString(variant.size),
    color: normalizeNullableString(variant.color),
    images: normalizeArray(variant.images),
    attributes: variant.attributes && typeof variant.attributes === "object"
      ? variant.attributes
      : normalizeJson(variant.attributes) || {},
  };

  return normalizedVariant;
};

const normalizeVariantRecords = (variantsValue, fallbackPrice = 0) => {
  if (!variantsValue) {
    return [];
  }

  const variantSource = Array.isArray(variantsValue)
    ? variantsValue
    : extractLegacyVariantEntries(variantsValue);

  return variantSource
    .filter((variant) => variant && typeof variant === "object")
    .map((variant) => normalizeVariantRecord(variant, fallbackPrice))
    .filter((variant) => variant.sku || variant.size || variant.color || variant.images.length);
};

const serializeVariantRecord = (variant = {}, fallbackPrice = 0) => ({
  id: normalizeNullableString(variant.id),
  sku: normalizeNullableString(variant.sku),
  price:
    variant.price === null || variant.price === undefined || variant.price === ""
      ? fallbackPrice
      : normalizeInteger(variant.price, fallbackPrice),
  stock: Math.max(0, normalizeInteger(variant.stock, 0)),
  size: normalizeNullableString(variant.size),
  color: normalizeNullableString(variant.color),
  images: normalizeArray(variant.images),
  attributes: variant.attributes && typeof variant.attributes === "object"
    ? variant.attributes
    : normalizeJson(variant.attributes) || {},
});

const getProductVariantRecords = (product = {}) => {
  if (Array.isArray(product.variantRecords) && product.variantRecords.length) {
    return product.variantRecords.map((variant) =>
      serializeVariantRecord(variant, normalizeInteger(product.price, 0))
    );
  }

  return normalizeVariantRecords(product.variants, normalizeInteger(product.price, 0));
};

const deriveProductInventoryFields = ({
  variants = [],
  sizes = [],
  colors = [],
  stock = 0,
}) => {
  if (!variants.length) {
    return {
      sizes: uniqueOptions(sizes),
      colors: uniqueOptions(colors),
      stock: Math.max(0, normalizeInteger(stock, 0)),
    };
  }

  return {
    sizes: uniqueOptions(variants.map((variant) => variant.size)),
    colors: uniqueOptions(variants.map((variant) => variant.color)),
    stock: variants.reduce((sum, variant) => sum + Math.max(0, normalizeInteger(variant.stock, 0)), 0),
  };
};

const resolveVariantMatch = (variants, { variantId, size, color }) => {
  if (!variants.length) {
    return null;
  }

  if (variantId) {
    return variants.find((variant) => normalizeString(variant.id) === normalizeString(variantId)) || null;
  }

  const normalizedSize = normalizeNullableString(size);
  const normalizedColor = normalizeNullableString(color);

  if (normalizedSize || normalizedColor) {
    return (
      variants.find((variant) => {
        const sizeMatches = !normalizedSize || optionEquals(variant.size, normalizedSize);
        const colorMatches = !normalizedColor || optionEquals(variant.color, normalizedColor);
        return sizeMatches && colorMatches;
      }) || null
    );
  }

  return variants[0] || null;
};

const resolveProductVariantSelection = (product = {}, { variantId, size, color, quantity = 1 } = {}) => {
  const variants = getProductVariantRecords(product);
  const basePrice = normalizeInteger(product.price, 0);
  const compareAtPrice = normalizeInteger(product.compareAtPrice, null);

  if (!variants.length) {
    const availableSizes = uniqueOptions(product.sizes || []);
    const availableColors = uniqueOptions(product.colors || []);
    const resolvedSize = normalizeNullableString(size) || availableSizes[0] || null;
    const resolvedColor = normalizeNullableString(color) || availableColors[0] || null;
    const productStock = Math.max(0, normalizeInteger(product.stock, 0));

    if (
      availableSizes.length &&
      resolvedSize &&
      !availableSizes.some((entry) => optionEquals(entry, resolvedSize))
    ) {
      return { valid: false, error: `${resolvedSize} is not an available size for this product.` };
    }

    if (
      availableColors.length &&
      resolvedColor &&
      !availableColors.some((entry) => optionEquals(entry, resolvedColor))
    ) {
      return { valid: false, error: `${resolvedColor} is not an available color for this product.` };
    }

    if (productStock <= 0) {
      return { valid: false, error: "This product is currently out of stock." };
    }

    if (productStock < quantity) {
      return {
        valid: false,
        error: `Only ${productStock} item(s) available for the selected product.`,
      };
    }

    return {
      valid: true,
      variantId: null,
      variantSku: normalizeNullableString(product.sku),
      size: resolvedSize,
      color: resolvedColor,
      availableSizes,
      availableColors,
      stock: productStock,
      unitPrice: basePrice,
      compareAtPrice,
      images: normalizeArray(product.images),
      variants: [],
    };
  }

  const availableSizes = uniqueOptions(variants.map((variant) => variant.size));
  const availableColors = uniqueOptions(variants.map((variant) => variant.color));
  const matchedVariant = resolveVariantMatch(variants, { variantId, size, color });

  if (!matchedVariant) {
    return {
      valid: false,
      error: "This size and color combination is not available.",
    };
  }

  if (matchedVariant.stock <= 0) {
    return {
      valid: false,
      error: "This variant is currently out of stock.",
    };
  }

  if (matchedVariant.stock < quantity) {
    return {
      valid: false,
      error: `Only ${matchedVariant.stock} item(s) available for the selected variant.`,
    };
  }

  return {
    valid: true,
    variantId: matchedVariant.id,
    variantSku: matchedVariant.sku,
    size: matchedVariant.size,
    color: matchedVariant.color,
    availableSizes,
    availableColors,
    stock: matchedVariant.stock,
    unitPrice:
      matchedVariant.price === null || matchedVariant.price === undefined
        ? basePrice
        : normalizeInteger(matchedVariant.price, basePrice),
    compareAtPrice,
    images: matchedVariant.images.length ? matchedVariant.images : normalizeArray(product.images),
    variants,
  };
};

module.exports = {
  deriveProductInventoryFields,
  extractLegacyVariantEntries,
  getProductVariantRecords,
  normalizeArray,
  normalizeInteger,
  normalizeJson,
  normalizeNullableString,
  normalizeOptionValue,
  normalizeVariantRecord,
  normalizeVariantRecords,
  optionEquals,
  resolveProductVariantSelection,
  serializeVariantRecord,
  uniqueOptions,
  hasOwn,
};
