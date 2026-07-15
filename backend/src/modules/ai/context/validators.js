// backend/src/modules/ai/context/validators.js
const SENSITIVE_KEYS = ["password", "tokenVersion", "refreshToken", "email", "phone"];

const stripSensitive = (obj) => {
  if (!obj || typeof obj !== "object") return obj;
  const clean = Array.isArray(obj) ? [] : {};
  for (const [key, value] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.includes(key)) continue;
    clean[key] = typeof value === "object" ? stripSensitive(value) : value;
  }
  return clean;
};

module.exports = { stripSensitive };
