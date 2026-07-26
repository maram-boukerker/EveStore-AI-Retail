const PREDEFINED_COLOR_MAP = {
  black: "#000000",
  white: "#ffffff",
  red: "#ff0000",
  blue: "#0000ff",
  green: "#008000",
  yellow: "#ffd700",
  pink: "#ffc0cb",
  purple: "#800080",
  orange: "#ffa500",
  grey: "#808080",
  gray: "#808080",
  silver: "#c0c0c0",
  gold: "#d4af37",
  brown: "#7a4b2a",
  beige: "#d9c4a2",
  cream: "#f3ede1",
  ivory: "#fffff0",
  burgundy: "#5b0b0f",
  burgandy: "#5b0b0f",
  wine: "#5b0b0f",
  navy: "#000080",
  maroon: "#800000",
  teal: "#008080",
  olive: "#808000",
  cyan: "#00ffff",
  magenta: "#ff00ff",
};

const LIGHT_COLOR_NAMES = new Set(["white", "cream", "beige", "ivory", "silver", "yellow"]);

const normalizeColorName = (colorName = "") => String(colorName).trim().toLowerCase();

const stringToColorHash = (value = "") => {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = value.charCodeAt(index) + ((hash << 5) - hash);
    hash |= 0;
  }

  return Math.abs(hash);
};

export const getColorHex = (colorName = "") => {
  const normalized = normalizeColorName(colorName);

  if (!normalized) {
    return "#d9c4a2";
  }

  if (PREDEFINED_COLOR_MAP[normalized]) {
    return PREDEFINED_COLOR_MAP[normalized];
  }

  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(normalized)) {
    return normalized;
  }

  const hash = stringToColorHash(normalized);
  const hex = (hash & 0xffffff).toString(16).padStart(6, "0");
  return `#${hex}`;
};

export const isLightColorName = (colorName = "") => {
  const normalized = normalizeColorName(colorName);

  if (!normalized) {
    return false;
  }

  if (LIGHT_COLOR_NAMES.has(normalized)) {
    return true;
  }

  const hex = getColorHex(normalized).replace("#", "");
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;

  return luminance > 0.8;
};

export const getColorSwatchStyle = (colorName = "") => ({
  backgroundColor: getColorHex(colorName),
  border: isLightColorName(colorName) ? "1px solid #bca4a4" : "1px solid transparent",
});
