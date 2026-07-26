/**
 * AR product write invariants and read-side primary mode (phase 1: no schema migration).
 * - arLevel: only "none" = off, any other value = AR enabled (basic/advanced are not used as business tiers).
 * - arPrimaryMode (payload only, not stored): off | ai_try_on | virtual_try_on
 */

const AR_PRIMARY_MODES = {
  OFF: "off",
  AI: "ai_try_on",
  VIRTUAL: "virtual_try_on",
  INCOMPLETE: "incomplete",
};

const toTrimmed = (v) => (typeof v === "string" ? v.trim() : "");

const isArLevelOn = (arLevel) => Boolean(toTrimmed(arLevel)) && toTrimmed(arLevel).toLowerCase() !== "none";

const hasMeaningfulRealtime = (p = {}) => {
  if (!p || typeof p !== "object") {
    return false;
  }
  const mode = toTrimmed(p.realtimeMode).toLowerCase() || "none";
  if (mode === "space" || mode === "virtual_try_on") {
    return true;
  }
  return [p.realtimeEmbedUrl, p.realtimeLaunchUrl, p.realtimeAssetId, p.realtimeProvider]
    .map((x) => toTrimmed(x))
    .some(Boolean);
};

const normalizeArPrimaryModeInput = (value) => {
  if (value == null) {
    return null;
  }
  const s = String(value).trim().toLowerCase();
  if (!s || s === "off" || s === "none" || s === "false") {
    return AR_PRIMARY_MODES.OFF;
  }
  if (s === "ai_try_on" || s === "ai" || s === "ai_tryon") {
    return AR_PRIMARY_MODES.AI;
  }
  if (s === "virtual_try_on" || s === "virtual" || s === "realtime") {
    return AR_PRIMARY_MODES.VIRTUAL;
  }
  return null;
};

/**
 * Public read model: off | ai_try_on | virtual_try_on | incomplete
 * Legacy conflict: if aiTryOnEnabled === true, that wins (AI path) over concurrent realtime data until next save normalizes.
 */
const deriveArPrimaryMode = (product = {}) => {
  if (!isArLevelOn(product.arLevel)) {
    return AR_PRIMARY_MODES.OFF;
  }
  if (product.aiTryOnEnabled === true) {
    return AR_PRIMARY_MODES.AI;
  }
  const mode = toTrimmed(product.realtimeMode).toLowerCase() || "none";
  if (mode === "space" || mode === "virtual_try_on") {
    return AR_PRIMARY_MODES.VIRTUAL;
  }
  if (hasMeaningfulRealtime(product)) {
    return AR_PRIMARY_MODES.VIRTUAL;
  }
  return AR_PRIMARY_MODES.INCOMPLETE;
};

const inferWriteMode = ({ arPrimaryModeFromPayload, data }) => {
  if (arPrimaryModeFromPayload) {
    return arPrimaryModeFromPayload;
  }

  if (data.aiTryOnEnabled === true) {
    return AR_PRIMARY_MODES.AI;
  }

  const rMode = toTrimmed(data.realtimeMode).toLowerCase() || "none";
  if (rMode === "space" || rMode === "virtual_try_on") {
    return AR_PRIMARY_MODES.VIRTUAL;
  }
  if (data.aiTryOnEnabled === false && hasMeaningfulRealtime(data)) {
    return AR_PRIMARY_MODES.VIRTUAL;
  }
  if (hasMeaningfulRealtime(data) && data.aiTryOnEnabled !== true) {
    return AR_PRIMARY_MODES.VIRTUAL;
  }

  const raw = data.arLevel;
  const al = raw != null && String(raw).trim() ? String(raw).trim().toLowerCase() : "none";
  if (al === "none") {
    return AR_PRIMARY_MODES.OFF;
  }

  // Do not infer from basic vs advanced (legacy tier labels). Use only field data.
  if (isArLevelOn({ arLevel: al })) {
    if (toTrimmed(data.aiTryOnProvider) || toTrimmed(data.aiTryOnEndpoint)) {
      return AR_PRIMARY_MODES.AI;
    }
    if (hasMeaningfulRealtime(data)) {
      return AR_PRIMARY_MODES.VIRTUAL;
    }
  }

  return AR_PRIMARY_MODES.OFF;
};

const CANONICAL_AR_ON_LEVEL = "basic";

/**
 * Mutates `data` (AR subset) to satisfy write invariants for Prisma.
 * off: clear AI, realtime, 3D
 * ai_try_on: keep AI, clear realtime, optional 3D
 * virtual_try_on: keep realtime, clear AI fields, optional 3D
 */
const applyArWriteInvariants = (data, mode) => {
  if (mode === AR_PRIMARY_MODES.OFF) {
    data.arLevel = "none";
    data.has3DModel = false;
    data.modelUrl = null;
    data.aiTryOnEnabled = false;
    data.aiTryOnProvider = null;
    data.aiTryOnEndpoint = null;
    data.realtimeMode = "none";
    data.realtimeProvider = null;
    data.realtimeEmbedUrl = null;
    data.realtimeLaunchUrl = null;
    data.realtimeAssetId = null;
    return;
  }

  data.arLevel = CANONICAL_AR_ON_LEVEL;

  if (mode === AR_PRIMARY_MODES.AI) {
    if (data.aiTryOnEnabled !== true) {
      data.aiTryOnEnabled = true;
    }
    data.realtimeMode = "none";
    data.realtimeProvider = null;
    data.realtimeEmbedUrl = null;
    data.realtimeLaunchUrl = null;
    data.realtimeAssetId = null;
  }

  if (mode === AR_PRIMARY_MODES.VIRTUAL) {
    data.aiTryOnEnabled = false;
    data.aiTryOnProvider = null;
    data.aiTryOnEndpoint = null;
  }
};

/**
 * When any of these keys appear on the request body, run full AR invariants
 * (so partial AR patches still normalize, not only arPrimaryMode/arLevel).
 * Admin and AR3D should always send arPrimaryMode; this list is a safety net.
 */
const AR_INVARIANT_TRIGGER_KEYS = [
  "arPrimaryMode",
  "arLevel",
  "aiTryOnEnabled",
  "has3DModel",
  "modelUrl",
  "aiTryOnProvider",
  "aiTryOnEndpoint",
  "realtimeMode",
  "realtimeProvider",
  "realtimeAssetId",
  "realtimeEmbedUrl",
  "realtimeLaunchUrl",
];

const shouldRunArInvariant = ({ payload, isCreate }) => {
  if (isCreate) {
    return true;
  }
  if (!payload || typeof payload !== "object") {
    return false;
  }
  return AR_INVARIANT_TRIGGER_KEYS.some((key) => Object.prototype.hasOwnProperty.call(payload, key));
};

module.exports = {
  AR_PRIMARY_MODES,
  applyArWriteInvariants,
  deriveArPrimaryMode,
  inferWriteMode,
  isArLevelOn,
  hasMeaningfulRealtime,
  normalizeArPrimaryModeInput,
  shouldRunArInvariant,
};
