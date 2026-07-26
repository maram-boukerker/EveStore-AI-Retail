const fs = require("fs");
const path = require("path");

const iconPath = path.resolve(__dirname, "assets", "icon.icns");

if (!fs.existsSync(iconPath)) {
  console.error("[packaging] Missing macOS app icon:", iconPath);
  console.error(
    "[packaging] Add frontend/electron/assets/icon.icns before running package:ops:dir or package:ops:mac."
  );
  process.exit(1);
}

console.log(`[packaging] Using app icon: ${iconPath}`);
