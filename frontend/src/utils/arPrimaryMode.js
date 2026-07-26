/**
 * AR primary mode for admin forms (phase 1 — mirrors backend arProductWrite semantics).
 * Values: off | ai_try_on | virtual_try_on
 */

export const AR_PRIMARY = {
  OFF: "off",
  AI: "ai_try_on",
  VIRTUAL: "virtual_try_on",
};

/**
 * @param {Record<string, any>|null|undefined} product
 * @returns {"off"|"ai_try_on"|"virtual_try_on"}
 */
export const getArPrimaryModeFromProduct = (product) => {
  if (!product) {
    return AR_PRIMARY.OFF;
  }
  const fromApi = product.arPrimaryMode;
  if (fromApi === "incomplete") {
    if (product.aiTryOnEnabled) {
      return AR_PRIMARY.AI;
    }
    if (product.realtimeMode && product.realtimeMode !== "none") {
      return AR_PRIMARY.VIRTUAL;
    }
    return AR_PRIMARY.AI;
  }
  if (fromApi === "off" || fromApi === AR_PRIMARY.AI || fromApi === AR_PRIMARY.VIRTUAL) {
    return fromApi;
  }
  if (!product.arLevel || product.arLevel === "none") {
    return AR_PRIMARY.OFF;
  }
  if (product.aiTryOnEnabled) {
    return AR_PRIMARY.AI;
  }
  if (product.realtimeMode && product.realtimeMode !== "none") {
    return AR_PRIMARY.VIRTUAL;
  }
  if (product.realtimeEmbedUrl || product.realtimeLaunchUrl || product.realtimeAssetId) {
    return AR_PRIMARY.VIRTUAL;
  }
  return AR_PRIMARY.AI;
};
