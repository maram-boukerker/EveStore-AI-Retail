import { normalizeAssetUrl } from "../api/productsService";
import getLocalizedText from "./getLocalizedText";

const configuredLayer = (value) => (typeof value === "string" ? value.toLowerCase().trim() : "");

/** Must match AvatarCanvas ASSET_TYPES values */
const DRESSING_ASSET_AUTO = "auto_fit_cutout";
const DRESSING_ASSET_FULL_STAGE = "aligned_full_stage_overlay";
const DRESSING_ASSET_MULTI = "multi_part_outfit";

/**
 * When API embeds incomplete metadata, infer asset mode from which dressing URLs exist
 * (matches manager/catalog behavior so saved/receipt previews match the builder).
 */
export function inferDressingAssetTypeFromProduct(p = {}) {
  const raw = String(p.dressingRoomAssetType || "").trim().toLowerCase();
  if (raw === DRESSING_ASSET_AUTO || raw === DRESSING_ASSET_FULL_STAGE || raw === DRESSING_ASSET_MULTI) {
    return raw;
  }
  if (raw) {
    return raw;
  }
  if (String(p.dressingRoomOverlayImage || "").trim()) {
    return DRESSING_ASSET_FULL_STAGE;
  }
  const hasUpper = String(p.dressingRoomUpperImage || "").trim();
  const hasLower = String(p.dressingRoomLowerImage || "").trim();
  const hasAcc = String(p.dressingRoomAccessoryImage || "").trim();
  if (hasUpper || hasLower || hasAcc) {
    return DRESSING_ASSET_MULTI;
  }
  return DRESSING_ASSET_AUTO;
}

const pickUrl = (preferred, fallback) => {
  const a = typeof preferred === "string" ? preferred.trim() : "";
  const b = typeof fallback === "string" ? fallback.trim() : "";
  return a || b;
};

/** Ensure all dressing / thumbnail URLs on a builder line are absolute where possible. */
export function normalizeBuilderLineImageFields(line) {
  if (!line || typeof line !== "object") {
    return line;
  }
  return {
    ...line,
    image: normalizeAssetUrl(line.image || ""),
    dressingRoomImage: normalizeAssetUrl(line.dressingRoomImage || ""),
    dressingRoomOverlayImage: normalizeAssetUrl(line.dressingRoomOverlayImage || ""),
    dressingRoomUpperImage: normalizeAssetUrl(line.dressingRoomUpperImage || ""),
    dressingRoomLowerImage: normalizeAssetUrl(line.dressingRoomLowerImage || ""),
    dressingRoomAccessoryImage: normalizeAssetUrl(line.dressingRoomAccessoryImage || ""),
  };
}

/**
 * Merge saved outfit lines with live catalog products so dressing URLs match the normalized catalog
 * (fixes broken overlays on edit when embedded paths differ). Preserves layer, userPosition, variantId.
 */
export function enrichBuilderItemsWithCatalog(items, products = []) {
  if (!Array.isArray(items) || !items.length) {
    return [];
  }
  const byId = new Map(products.map((p) => [String(p.id), p]));
  return items.map((line) => {
    const base = normalizeBuilderLineImageFields(line);
    const cat = byId.get(String(line.productId));
    if (!cat) {
      return base;
    }
    const catLayer = typeof cat.dressingRoomLayer === "string" ? cat.dressingRoomLayer.toLowerCase().trim() : "";
    return normalizeBuilderLineImageFields({
      ...base,
      name: getLocalizedText(cat.title || cat.name, base.name),
      image: pickUrl(cat.image, base.image),
      dressingRoomImage: pickUrl(cat.dressingRoomImage, base.dressingRoomImage),
      dressingRoomOverlayImage: pickUrl(cat.dressingRoomOverlayImage, base.dressingRoomOverlayImage),
      dressingRoomUpperImage: pickUrl(cat.dressingRoomUpperImage, base.dressingRoomUpperImage),
      dressingRoomLowerImage: pickUrl(cat.dressingRoomLowerImage, base.dressingRoomLowerImage),
      dressingRoomAccessoryImage: pickUrl(cat.dressingRoomAccessoryImage, base.dressingRoomAccessoryImage),
      dressingRoomAssetType: inferDressingAssetTypeFromProduct({
        dressingRoomAssetType: cat.dressingRoomAssetType || base.dressingRoomAssetType,
        dressingRoomOverlayImage: pickUrl(cat.dressingRoomOverlayImage, base.dressingRoomOverlayImage),
        dressingRoomUpperImage: pickUrl(cat.dressingRoomUpperImage, base.dressingRoomUpperImage),
        dressingRoomLowerImage: pickUrl(cat.dressingRoomLowerImage, base.dressingRoomLowerImage),
        dressingRoomAccessoryImage: pickUrl(cat.dressingRoomAccessoryImage, base.dressingRoomAccessoryImage),
      }),
      price: Number(cat.price) || base.price,
      productPosition:
        cat.dressingRoomPosition && typeof cat.dressingRoomPosition === "object"
          ? cat.dressingRoomPosition
          : base.productPosition,
      scale:
        cat.dressingRoomScale === null || cat.dressingRoomScale === undefined
          ? base.scale
          : Number(cat.dressingRoomScale),
      category: base.category || cat.category?.slug || cat.slug || "",
      categoryLabel: getLocalizedText(
        cat.category?.name || cat.category?.title,
        base.categoryLabel || "Category"
      ),
      dressingRoomLayer: base.dressingRoomLayer || catLayer || null,
      productId: base.productId,
      variantId: base.variantId,
      layer: base.layer,
      userPosition: base.userPosition,
    });
  });
}

const userPositionFromSaved = (position) => {
  if (!position || typeof position !== "object") {
    return null;
  }
  const offsetX = Number(position.offsetX);
  const offsetY = Number(position.offsetY);
  const scale = Number(position.scale);
  const hasOffset = Number.isFinite(offsetX) || Number.isFinite(offsetY);
  const hasScale = Number.isFinite(scale) && scale > 0;
  if (!hasOffset && !hasScale) {
    return null;
  }
  const next = {};
  if (Number.isFinite(offsetX)) next.offsetX = offsetX;
  if (Number.isFinite(offsetY)) next.offsetY = offsetY;
  if (hasScale) next.scale = scale;
  return Object.keys(next).length ? next : null;
};

/**
 * Maps API outfit line + embedded product to AvatarCanvas item shape (URLs should already be normalized).
 */
export function mapOutfitItemToAvatarCanvasItem(item) {
  const p = item?.product || {};
  const slugLayer = configuredLayer(p.dressingRoomLayer);
  const assetType = inferDressingAssetTypeFromProduct(p);
  return normalizeBuilderLineImageFields({
    productId: item.productId,
    name: getLocalizedText(p.name || p.title, "Product"),
    image: pickUrl(p.image, p.images?.[0]),
    dressingRoomImage: p.dressingRoomImage || "",
    dressingRoomAssetType: assetType,
    dressingRoomOverlayImage: p.dressingRoomOverlayImage || "",
    dressingRoomUpperImage: p.dressingRoomUpperImage || "",
    dressingRoomLowerImage: p.dressingRoomLowerImage || "",
    dressingRoomAccessoryImage: p.dressingRoomAccessoryImage || "",
    category: item.category || p.category?.slug || "",
    categoryLabel: getLocalizedText(p.category?.name, item.category || "Category"),
    layer: item.layer || "accessories",
    dressingRoomLayer: slugLayer || null,
    productPosition:
      p.dressingRoomPosition && typeof p.dressingRoomPosition === "object" ? p.dressingRoomPosition : null,
    scale: p.dressingRoomScale === null || p.dressingRoomScale === undefined ? null : Number(p.dressingRoomScale),
    userPosition: userPositionFromSaved(item.position),
  });
}

/**
 * Hydrates builder selectedItems from a saved outfit (for /dressing-room?outfitId=).
 */
export function mapOutfitItemToBuilderSelectedItem(item) {
  const p = item?.product || {};
  const slugLayer = configuredLayer(p.dressingRoomLayer);
  const categorySlug = item.category || p.category?.slug || "";
  const assetType = inferDressingAssetTypeFromProduct(p);
  return normalizeBuilderLineImageFields({
    productId: item.productId,
    variantId: item.variantId || null,
    name: getLocalizedText(p.name || p.title, "Product"),
    image: pickUrl(p.image, p.images?.[0]),
    dressingRoomImage: p.dressingRoomImage || "",
    dressingRoomAssetType: assetType,
    dressingRoomOverlayImage: p.dressingRoomOverlayImage || "",
    dressingRoomUpperImage: p.dressingRoomUpperImage || "",
    dressingRoomLowerImage: p.dressingRoomLowerImage || "",
    dressingRoomAccessoryImage: p.dressingRoomAccessoryImage || "",
    price: Number(p.price) || 0,
    category: categorySlug,
    categoryLabel: getLocalizedText(p.category?.name, categorySlug || "Category"),
    layer: item.layer || "accessories",
    dressingRoomLayer: slugLayer || null,
    productPosition:
      p.dressingRoomPosition && typeof p.dressingRoomPosition === "object" ? p.dressingRoomPosition : null,
    userPosition: userPositionFromSaved(item.position),
    scale: p.dressingRoomScale === null || p.dressingRoomScale === undefined ? null : Number(p.dressingRoomScale),
  });
}

/**
 * Single path for Saved Outfits + Receipt + any raw API outfit line list → AvatarCanvas items.
 * Mirrors builder: map API lines, normalize URLs, then merge live catalog (same as dressing room stage).
 */
export function buildAvatarCanvasItemsFromOutfitLines(outfitItems = [], catalogProducts = []) {
  const mapped = (outfitItems || []).map(mapOutfitItemToAvatarCanvasItem);
  return enrichBuilderItemsWithCatalog(mapped, catalogProducts);
}
