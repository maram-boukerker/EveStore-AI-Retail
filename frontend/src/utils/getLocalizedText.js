const getLocalizedText = (value, fallback = "Untitled") => {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (typeof value === "object") {
    return value.en || value.fr || value.ar || Object.values(value).find(Boolean) || fallback;
  }
  return fallback;
};

export default getLocalizedText;
