import getLocalizedText from "../../utils/getLocalizedText";
import { useMemo, useRef, useState } from "react";
import DefaultAvatarSvg from "./DefaultAvatarSvg";

const LAYER_ORDER = [
  "bottoms",
  "dresses",
  "tops",
  "jackets",
  "shoes",
  "bags",
  "accessories",
];
const ASSET_TYPES = {
  AUTO: "auto_fit_cutout",
  FULL_STAGE: "aligned_full_stage_overlay",
  MULTI_PART: "multi_part_outfit",
};
const FIT_DEBUG_ENABLED =
  typeof window !== "undefined" && window.localStorage.getItem("eve_dressing_debug") === "1";
const hasNumeric = (value) => Number.isFinite(Number(value));

/** ~70px upward on a typical dressing-room stage height, expressed as % of stage. */
const AUTO_FIT_VERTICAL_NUDGE_PERCENT = 7;
/** Face/neck accessories: smaller lift so eyewear stays on the face. */
const AUTO_FIT_FACE_VERTICAL_NUDGE_PERCENT = 2.5;

/** Stage-relative body zones (% of canvas) — top = top edge, left = horizontal anchor (translateX -50%) */
const AVATAR_BODY_ZONES = {
  face: { top: 14, left: 50, width: 16, height: 10 },
  neck: { top: 24, left: 50, width: 18, height: 8 },
  upperBody: { top: 30, left: 50, width: 34, height: 24 },
  fullBody: { top: 28, left: 50, width: 42, height: 56 },
  lowerBody: { top: 54, left: 50, width: 34, height: 34 },
  feet: { top: 85, left: 50, width: 26, height: 10 },
  rightHand: { top: 56, left: 68, width: 20, height: 22 },
  leftHand: { top: 56, left: 32, width: 20, height: 22 },
};

const Z_INDEX_BY_LAYER = {
  bottoms: 20,
  dresses: 30,
  tops: 40,
  jackets: 50,
  shoes: 60,
  bags: 70,
  accessories: 80,
};

const itemSearchText = (item = {}) =>
  `${item?.category || ""} ${item?.categoryLabel || ""} ${getLocalizedText(item?.name, "")}`.toLowerCase();

/**
 * Keyword overrides before generic layer→zone (glasses → face, bags → hand, etc.)
 */
const inferZoneOverrideFromText = (text) => {
  if (/\b(glasses?|eyewear|sunglasses?|specs?|goggles?)\b/.test(text)) return "face";
  if (/\b(earrings?|ear studs?)\b/.test(text)) return "face";
  if (/\b(necklace|choker|pendant)\b/.test(text)) return "neck";
  if (/\b(scarf|shawls?|collar\s*chain)\b/.test(text)) return "neck";
  if (/\b(hat|hats|beanie|cap|fedora|beret)\b/.test(text)) return "face";
  if (/\b(bracelet|wrist)\b/.test(text)) return "rightHand";
  if (/\b(ring|rings)\b/.test(text)) return "rightHand";
  if (/\bbelts?\b/.test(text)) return "lowerBody";
  return null;
};

/**
 * Auto-fit preset from body zone + garment role.
 */
const getAutoFitPreset = (item, fitKey) => {
  const text = itemSearchText(item);
  const zoneKey = inferZoneOverrideFromText(text);

  if (zoneKey && (fitKey === "accessories" || fitKey === "multiAccessory")) {
    const zone = AVATAR_BODY_ZONES[zoneKey];
    const zIndex =
      fitKey === "multiAccessory" ? 82 : Z_INDEX_BY_LAYER.accessories;
    if (zoneKey === "lowerBody" && fitKey === "accessories") {
      return {
        top: 48,
        left: 50,
        width: 28,
        height: 10,
        zIndex: Z_INDEX_BY_LAYER.accessories,
      };
    }
    return { ...zone, zIndex };
  }

  if (fitKey === "bags") {
    if (/\bcrossbody\b/.test(text) || /\bleft\b/.test(text)) {
      return { ...AVATAR_BODY_ZONES.leftHand, zIndex: Z_INDEX_BY_LAYER.bags };
    }
    return { ...AVATAR_BODY_ZONES.rightHand, zIndex: Z_INDEX_BY_LAYER.bags };
  }

  if (fitKey === "dresses") {
    return { ...AVATAR_BODY_ZONES.fullBody, zIndex: Z_INDEX_BY_LAYER.dresses };
  }

  if (fitKey === "tops") {
    return {
      ...AVATAR_BODY_ZONES.upperBody,
      top: 29,
      zIndex: Z_INDEX_BY_LAYER.tops,
    };
  }

  if (fitKey === "jackets") {
    return {
      top: 27,
      left: 50,
      width: 44,
      height: 28,
      zIndex: Z_INDEX_BY_LAYER.jackets,
    };
  }

  if (fitKey === "bottoms") {
    return {
      ...AVATAR_BODY_ZONES.lowerBody,
      top: 52,
      width: 38,
      height: 36,
      zIndex: Z_INDEX_BY_LAYER.bottoms,
    };
  }

  if (fitKey === "shoes") {
    return {
      ...AVATAR_BODY_ZONES.feet,
      top: 84,
      width: 28,
      height: 12,
      zIndex: Z_INDEX_BY_LAYER.shoes,
    };
  }

  if (fitKey === "multiUpper") {
    return {
      top: 26,
      left: 50,
      width: 46,
      height: 30,
      zIndex: 45,
    };
  }

  if (fitKey === "multiLower") {
    return {
      top: 53,
      left: 50,
      width: 40,
      height: 37,
      zIndex: 25,
    };
  }

  if (fitKey === "multiAccessory") {
    if (zoneKey) {
      const zone = AVATAR_BODY_ZONES[zoneKey];
      return { ...zone, zIndex: 82 };
    }
    return { ...AVATAR_BODY_ZONES.face, width: 14, height: 9, zIndex: 82 };
  }

  // Generic accessory fallback
  if (zoneKey) {
    const zone = AVATAR_BODY_ZONES[zoneKey];
    return { ...zone, zIndex: Z_INDEX_BY_LAYER.accessories };
  }
  return { ...AVATAR_BODY_ZONES.face, width: 15, height: 9, zIndex: Z_INDEX_BY_LAYER.accessories };
};

const getAutoFitVerticalNudgePercent = (item, fitKey) => {
  const zoneKey = inferZoneOverrideFromText(itemSearchText(item));
  const isFaceAccessory =
    fitKey === "multiAccessory" ||
    (fitKey === "accessories" && (zoneKey === "face" || zoneKey === "neck" || !zoneKey));

  if (isFaceAccessory || zoneKey === "face" || zoneKey === "neck") {
    return AUTO_FIT_FACE_VERTICAL_NUDGE_PERCENT;
  }

  return AUTO_FIT_VERTICAL_NUDGE_PERCENT;
};

const applyAutoFitVerticalNudge = (placement, item, fitKey) => {
  const nudge = getAutoFitVerticalNudgePercent(item, fitKey);
  return {
    ...placement,
    top: clamp(placement.top - nudge, 0, 95),
  };
};

/** Placement uses one coordinate system (% of stage). Display size differences are CSS-only (scale the same box). */
const getGarmentTypeFromText = (value = "") => {
  const normalized = String(value || "").toLowerCase();
  if (/\b(full[-\s]*body|full\s*outfit|dresses?|robes?|jumpsuits?|suits?|sets?|outfits?|coord|co-ord)\b/.test(normalized)) return "dresses";
  if (/\b(jackets?|coats?|blazers?|outerwear|parkas?|trenches?)\b/.test(normalized)) return "jackets";
  if (/\b(tops?|shirts?|blouses?|tees?|t-shirts?|sweaters?|hoodies?|cardigans?)\b/.test(normalized)) return "tops";
  if (/\b(bottoms?|pants?|jeans?|skirts?|trousers?|leggings?|shorts?)\b/.test(normalized)) return "bottoms";
  if (/\b(shoes?|heels?|boots?|sandals?|sneakers?|loafers?)\b/.test(normalized)) return "shoes";
  if (/\b(bags?|handbags?|clutch|tote|crossbody|purse)\b/.test(normalized)) return "bags";
  if (/\b(glasses|eyewear|necklace|earrings?|rings?|bracelet|hat|hats|scarf|scarves|accessor)\b/.test(normalized)) return "accessories";
  return "accessories";
};

const inferLayerFromItem = (item = {}) => {
  const name = getLocalizedText(item?.name, "");
  const candidate = `${item?.category || ""} ${item?.categoryLabel || ""} ${name}`;
  return getGarmentTypeFromText(candidate);
};

const resolveLayer = (item = {}) => {
  if (LAYER_ORDER.includes(item?.layer)) {
    return item.layer;
  }
  if (LAYER_ORDER.includes(item?.dressingRoomLayer)) {
    return item.dressingRoomLayer;
  }
  return inferLayerFromItem(item);
};

const normalizeAssetType = (item = {}) => {
  const value = String(item?.dressingRoomAssetType || "").trim().toLowerCase();
  if (value === ASSET_TYPES.FULL_STAGE) {
    return ASSET_TYPES.FULL_STAGE;
  }
  if (value === ASSET_TYPES.MULTI_PART) {
    return ASSET_TYPES.MULTI_PART;
  }
  return ASSET_TYPES.AUTO;
};

const getRenderableOverlays = (item = {}) => {
  const assetType = normalizeAssetType(item);
  const resolvedLayer = resolveLayer(item);

  if (assetType === ASSET_TYPES.FULL_STAGE) {
    const fullSrc = String(item?.dressingRoomOverlayImage || "").trim();
    if (!fullSrc) {
      return [];
    }
    return [
      {
        key: `${item.productId}-full-stage`,
        source: fullSrc,
        layer: "dresses",
        fitKey: "dresses",
        fullStage: true,
        originalItem: item,
      },
    ];
  }

  if (assetType === ASSET_TYPES.MULTI_PART) {
    const parts = [];
    const lowerSrc = String(item?.dressingRoomLowerImage || "").trim();
    if (lowerSrc) {
      parts.push({
        key: `${item.productId}-lower`,
        source: lowerSrc,
        layer: "bottoms",
        fitKey: "multiLower",
        originalItem: item,
      });
    }
    const upperSrc = String(item?.dressingRoomUpperImage || "").trim();
    if (upperSrc) {
      parts.push({
        key: `${item.productId}-upper`,
        source: upperSrc,
        layer: resolvedLayer === "jackets" ? "jackets" : "tops",
        fitKey: "multiUpper",
        originalItem: item,
      });
    }
    const accSrc = String(item?.dressingRoomAccessoryImage || "").trim();
    if (accSrc) {
      parts.push({
        key: `${item.productId}-accessory`,
        source: accSrc,
        layer: "accessories",
        fitKey: "multiAccessory",
        originalItem: item,
      });
    }
    return parts;
  }

  const cutoutSrc = String(item?.dressingRoomImage || "").trim();
  if (!cutoutSrc) {
    return [];
  }
  return [
    {
      key: `${item.productId}-cutout`,
      source: cutoutSrc,
      layer: resolvedLayer,
      fitKey: resolvedLayer,
      originalItem: item,
    },
  ];
};

const tunePlacementByAspectRatio = (placement, resolvedLayer, aspectRatio, fitKey = "") => {
  if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) {
    return placement;
  }

  const next = { ...placement };
  const isFullBody = resolvedLayer === "dresses" || fitKey === "dresses";

  if (aspectRatio <= 0.72) {
    if (isFullBody) {
      next.width *= 0.98;
      next.height *= 0.98;
    } else if (resolvedLayer === "bottoms" || fitKey === "multiLower") {
      next.height *= 1.06;
      next.width *= 1.04;
    } else if (resolvedLayer === "tops" || resolvedLayer === "jackets" || fitKey === "multiUpper") {
      next.height *= 1.05;
    }
  } else if (aspectRatio >= 1.35) {
    if (resolvedLayer === "bags" || resolvedLayer === "accessories" || resolvedLayer === "shoes") {
      next.width *= 1.12;
      next.height *= 0.88;
    } else if (isFullBody) {
      next.width *= 1.02;
      next.height *= 0.99;
    } else if (resolvedLayer === "bottoms" || fitKey === "multiLower") {
      next.width *= 1.05;
      next.top -= 0.5;
    }
  } else if (resolvedLayer === "bottoms" || fitKey === "multiLower") {
    next.width *= 1.03;
  }

  next.width = Math.max(8, Math.min(next.width, 96));
  next.height = Math.max(8, Math.min(next.height, 92));
  return next;
};

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

const applyUserAdjustment = (placement, adjustment) => {
  if (!adjustment || typeof adjustment !== "object") {
    return placement;
  }
  const offsetX = Number(adjustment.offsetX || 0);
  const offsetY = Number(adjustment.offsetY || 0);
  const scale = hasNumeric(adjustment.scale) ? clamp(Number(adjustment.scale), 0.2, 5) : 1;
  return {
    ...placement,
    left: clamp(placement.left + offsetX, 1, 99),
    top: clamp(placement.top + offsetY, 1, 95),
    width: clamp(placement.width * scale, 6, 98),
    height: clamp(placement.height * scale, 6, 94),
  };
};

const computeAlphaBoundingBox = (target) => {
  try {
    const width = target?.naturalWidth || 0;
    const height = target?.naturalHeight || 0;
    if (!width || !height || width > 4096 || height > 4096) {
      return null;
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      return null;
    }

    context.drawImage(target, 0, 0, width, height);
    const data = context.getImageData(0, 0, width, height).data;

    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const alpha = data[(y * width + x) * 4 + 3];
        if (alpha > 5) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      return null;
    }

    const boxWidth = maxX - minX + 1;
    const boxHeight = maxY - minY + 1;
    return {
      leftPadRatio: minX / width,
      topPadRatio: minY / height,
      contentWidthRatio: boxWidth / width,
      contentHeightRatio: boxHeight / height,
      contentAspectRatio: boxWidth / boxHeight,
      contentCenterXRatio: (minX + boxWidth / 2) / width,
      contentCenterYRatio: (minY + boxHeight / 2) / height,
    };
  } catch (error) {
    return null;
  }
};

const computeAutoPlacement = (item, fitKey, cropMeta = null) => {
  const preset = getAutoFitPreset(item, fitKey);
  const rawScale = Number(item?.scale);
  const manualScale = Number.isFinite(rawScale) && rawScale > 0 ? clamp(rawScale, 0.2, 5) : 1;
  const targetVisibleWidth = preset.width * manualScale;
  const targetVisibleHeight = preset.height * manualScale;
  const contentWidthRatio = clamp(cropMeta?.contentWidthRatio || 1, 0.1, 1);
  const contentHeightRatio = clamp(cropMeta?.contentHeightRatio || 1, 0.1, 1);
  const contentCenterX = clamp(cropMeta?.contentCenterXRatio || 0.5, 0.05, 0.95);
  const topPadRatio = clamp(cropMeta?.topPadRatio || 0, 0, 0.95);

  const width = targetVisibleWidth / contentWidthRatio;
  const height = targetVisibleHeight / contentHeightRatio;
  const left = preset.left - (contentCenterX - 0.5) * width;
  const top = preset.top - topPadRatio * height;

  const tuned = tunePlacementByAspectRatio(
    {
      left,
      top,
      width,
      height,
      zIndex: preset.zIndex,
    },
    fitKey === "multiUpper" ? "tops" : fitKey === "multiLower" ? "bottoms" : fitKey,
    cropMeta?.contentAspectRatio || null,
    fitKey
  );
  const nudged = applyAutoFitVerticalNudge(tuned, item, fitKey);

  return {
    ...nudged,
    left: clamp(nudged.left, 2, 98),
    top: clamp(nudged.top, 2, 95),
    width: clamp(nudged.width, 8, 96),
    height: clamp(nudged.height, 8, 92),
  };
};

const computePlacement = (item, fitKey = "accessories", cropMeta = null) => {
  const preset = getAutoFitPreset(item, fitKey);
  if (
    fitKey !== "multiUpper" &&
    fitKey !== "multiLower" &&
    fitKey !== "multiAccessory" &&
    item?.productPosition &&
    typeof item.productPosition === "object"
  ) {
    const top = Number(item.productPosition.top);
    const left = Number(item.productPosition.left);
    const x = Number(item.productPosition.x);
    const y = Number(item.productPosition.y);
    const width = Number(item.productPosition.width);
    const height = Number(item.productPosition.height);
    const absolutePlacement = {
      left: Number.isFinite(left) ? left : Number.isFinite(x) ? x : preset.left,
      top: Number.isFinite(top) ? top : Number.isFinite(y) ? y : preset.top,
      width: Number.isFinite(width) ? width : preset.width,
      height: Number.isFinite(height) ? height : preset.height,
      zIndex: preset.zIndex,
    };
    return applyUserAdjustment(absolutePlacement, item?.userPosition);
  }
  if (item?.position && typeof item.position === "object") {
    const top = Number(item.position.top);
    const left = Number(item.position.left);
    const x = Number(item.position.x);
    const y = Number(item.position.y);
    const width = Number(item.position.width);
    const height = Number(item.position.height);
    const scale = Number(item.scale);
    const normalizedScale = Number.isFinite(scale) && scale > 0 ? Math.max(0.2, Math.min(scale, 5)) : 1;
    const computedWidth = Number.isFinite(width)
      ? Math.max(1, Math.min(width * normalizedScale, 100))
      : Math.max(1, Math.min(preset.width * normalizedScale, 100));
    const computedHeight = Number.isFinite(height)
      ? Math.max(1, Math.min(height * normalizedScale, 100))
      : Math.max(1, Math.min(preset.height * normalizedScale, 100));
    const absolutePlacement = {
      left: Number.isFinite(left) ? left : Number.isFinite(x) ? x : preset.left,
      top: Number.isFinite(top) ? top : Number.isFinite(y) ? y : preset.top,
      width: computedWidth,
      height: computedHeight,
      zIndex: preset.zIndex,
    };
    return applyUserAdjustment(absolutePlacement, item?.userPosition);
  }
  return applyUserAdjustment(computeAutoPlacement(item, fitKey, cropMeta), item?.userPosition);
};

function AvatarCanvas({
  avatar,
  items = [],
  mode = "builder",
  className = "",
  selectedProductId = "",
  onSelectItem,
  onDragAdjustItem,
}) {
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
  const [imageMetaByProductId, setImageMetaByProductId] = useState({});
  const dragStateRef = useRef(null);
  const stageRef = useRef(null);
  const avatarSrc = useMemo(() => (typeof avatar?.image === "string" ? avatar.image.trim() : ""), [avatar?.image]);
  const shouldUseImage = Boolean(avatarSrc && !avatarLoadFailed);
  const sortedItems = [...items].sort(
    (left, right) => LAYER_ORDER.indexOf(resolveLayer(left)) - LAYER_ORDER.indexOf(resolveLayer(right))
  );
  const renderableOverlays = sortedItems
    .flatMap((item) => getRenderableOverlays(item))
    .sort((left, right) => LAYER_ORDER.indexOf(left.layer) - LAYER_ORDER.indexOf(right.layer));

  return (
    <div className={`dressing-room__canvas dressing-room__canvas--${mode} ${className}`.trim()} ref={stageRef}>
      <span className="dressing-room__stage-glow" aria-hidden="true" />
      <span className="dressing-room__stage-podium" aria-hidden="true" />
      <div className="dressing-room__avatar-stack">
        {shouldUseImage ? (
          <img
            className="dressing-room__avatar-base dressing-room__avatar-base--back"
            src={avatarSrc}
            alt={mode === "builder" ? getLocalizedText(avatar?.label, "Avatar") : ""}
            role={mode === "builder" ? undefined : "presentation"}
            onError={() => {
              console.warn("[DressingRoom] Avatar image failed to load, falling back to SVG:", avatarSrc);
              setAvatarLoadFailed(true);
            }}
          />
        ) : (
          <DefaultAvatarSvg className="dressing-room__avatar-base dressing-room__avatar-base--svg dressing-room__avatar-base--back" />
        )}
        {renderableOverlays.map((overlayItem) => {
          const overlaySrc = String(overlayItem.source || "").trim();
          if (!overlaySrc) {
            return null;
          }
          const fitKey = overlayItem.fitKey || overlayItem.layer;
          const imageMeta = imageMetaByProductId[overlayItem.key] || null;
          const placement = overlayItem.fullStage
            ? null
            : computePlacement(overlayItem.originalItem, fitKey, imageMeta);
          if (FIT_DEBUG_ENABLED && !overlayItem.fullStage) {
            console.log("[AvatarCanvasPlacement]", {
              mode,
              productName: getLocalizedText(overlayItem.originalItem.name, "Outfit product"),
              fitKey,
              assetType: overlayItem.originalItem.dressingRoomAssetType || ASSET_TYPES.AUTO,
              layer: overlayItem.layer,
              userPosition: overlayItem.originalItem.userPosition || null,
              productPosition: overlayItem.originalItem.productPosition || null,
              legacyPosition: overlayItem.originalItem.position || null,
              finalPlacement: placement,
              hasCropMeta: Boolean(imageMeta),
              imageNaturalSize: imageMeta
                ? { width: imageMeta.naturalWidth || 0, height: imageMeta.naturalHeight || 0 }
                : null,
              contentBounds: imageMeta
                ? {
                    leftPadRatio: imageMeta.leftPadRatio,
                    topPadRatio: imageMeta.topPadRatio,
                    contentWidthRatio: imageMeta.contentWidthRatio,
                    contentHeightRatio: imageMeta.contentHeightRatio,
                  }
                : null,
            });
          }
          return (
            <img
              key={overlayItem.key}
              className={`dressing-room__overlay dressing-room__overlay--${overlayItem.layer} ${
                overlayItem.fullStage ? "dressing-room__overlay--full-stage" : ""
              } ${
                FIT_DEBUG_ENABLED ? "dressing-room__overlay-debug" : ""
              } ${
                selectedProductId && selectedProductId === overlayItem.originalItem.productId
                  ? "dressing-room__overlay--selected"
                  : ""
              }`.trim()}
              style={{
                left: overlayItem.fullStage ? "0" : `${placement.left}%`,
                top: overlayItem.fullStage ? "0" : `${placement.top}%`,
                width: overlayItem.fullStage ? "100%" : `${placement.width}%`,
                height: overlayItem.fullStage
                  ? "100%"
                  : `${placement.height}%`,
                zIndex: overlayItem.fullStage ? 35 : placement.zIndex,
                transform: overlayItem.fullStage ? "none" : "translateX(-50%)",
              }}
              src={overlaySrc}
              alt=""
              role="presentation"
              onClick={() => {
                if (typeof onSelectItem === "function") {
                  onSelectItem(overlayItem.originalItem.productId);
                }
              }}
              onPointerDown={(event) => {
                if (overlayItem.fullStage) {
                  return;
                }
                if (typeof onSelectItem === "function") {
                  onSelectItem(overlayItem.originalItem.productId);
                }
                const rect = stageRef.current?.getBoundingClientRect();
                if (!rect || rect.width <= 0 || rect.height <= 0) {
                  return;
                }
                dragStateRef.current = {
                  productId: overlayItem.originalItem.productId,
                  pointerId: event.pointerId,
                  startClientX: event.clientX,
                  startClientY: event.clientY,
                  rectWidth: rect.width,
                  rectHeight: rect.height,
                  baseOffsetX: Number(overlayItem.originalItem.userPosition?.offsetX || 0),
                  baseOffsetY: Number(overlayItem.originalItem.userPosition?.offsetY || 0),
                };
                event.currentTarget.setPointerCapture?.(event.pointerId);
                event.preventDefault();
              }}
              onPointerMove={(event) => {
                const state = dragStateRef.current;
                if (!state || state.pointerId !== event.pointerId || typeof onDragAdjustItem !== "function") {
                  return;
                }
                const deltaX = event.clientX - state.startClientX;
                const deltaY = event.clientY - state.startClientY;
                const offsetXPercent = (deltaX / state.rectWidth) * 100;
                const offsetYPercent = (deltaY / state.rectHeight) * 100;
                onDragAdjustItem(state.productId, {
                  offsetX: state.baseOffsetX + offsetXPercent,
                  offsetY: state.baseOffsetY + offsetYPercent,
                });
                event.preventDefault();
              }}
              onPointerUp={(event) => {
                const state = dragStateRef.current;
                if (!state || state.pointerId !== event.pointerId) {
                  return;
                }
                dragStateRef.current = null;
                event.currentTarget.releasePointerCapture?.(event.pointerId);
              }}
              onPointerCancel={(event) => {
                const state = dragStateRef.current;
                if (!state || state.pointerId !== event.pointerId) {
                  return;
                }
                dragStateRef.current = null;
                event.currentTarget.releasePointerCapture?.(event.pointerId);
              }}
              onLoad={(event) => {
                const target = event.currentTarget;
                const ratio =
                  target?.naturalHeight > 0 ? target.naturalWidth / target.naturalHeight : null;
                if (!Number.isFinite(ratio) || ratio <= 0) {
                  return;
                }
                const alphaBox = computeAlphaBoundingBox(target);
                const nextMeta = {
                  contentAspectRatio: alphaBox?.contentAspectRatio || ratio,
                  naturalWidth: target?.naturalWidth || 0,
                  naturalHeight: target?.naturalHeight || 0,
                  leftPadRatio: alphaBox?.leftPadRatio || 0,
                  topPadRatio: alphaBox?.topPadRatio || 0,
                  contentWidthRatio: alphaBox?.contentWidthRatio || 1,
                  contentHeightRatio: alphaBox?.contentHeightRatio || 1,
                  contentCenterXRatio: alphaBox?.contentCenterXRatio || 0.5,
                  contentCenterYRatio: alphaBox?.contentCenterYRatio || 0.5,
                };
                setImageMetaByProductId((prev) => {
                  const existing = prev[overlayItem.key];
                  if (
                    existing &&
                    Math.abs((existing.contentAspectRatio || 0) - (nextMeta.contentAspectRatio || 0)) < 0.01 &&
                    Math.abs((existing.leftPadRatio || 0) - nextMeta.leftPadRatio) < 0.01 &&
                    Math.abs((existing.topPadRatio || 0) - nextMeta.topPadRatio) < 0.01
                  ) {
                    return prev;
                  }
                  return {
                    ...prev,
                    [overlayItem.key]: nextMeta,
                  };
                });
              }}
            />
          );
        })}
        <span className="dressing-room__avatar-front-layer" aria-hidden="true" />
      </div>
    </div>
  );
}

export default AvatarCanvas;
