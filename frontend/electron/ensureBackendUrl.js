const requiredEnv = "REACT_APP_API_BASE_URL";

if (!process.env[requiredEnv] || !String(process.env[requiredEnv]).trim()) {
  console.error(
    `[packaging] Missing ${requiredEnv}. Set it before building packaged Ops (example: https://api.evestore.dz).`
  );
  process.exit(1);
}

console.log(`[packaging] Using ${requiredEnv}=${process.env[requiredEnv]}`);
