// backend/src/modules/ai/context/validators.js
const SENSITIVE_KEYS = ["password", "tokenVersion", "refreshToken", "email", "phone"];

const stripSensitive = (obj) => {
  if (!obj) return obj;
  
  let plainObj = obj;
  // If it's an object, stringify it first to strip out Mongoose internal circular properties,
  // since JSON.stringify triggers Mongoose's toJSON() function securely.
  if (typeof obj === "object") {
    try {
      plainObj = JSON.parse(JSON.stringify(obj));
    } catch (e) {}
  }

  const strip = (data) => {
    if (!data || typeof data !== "object") return data;
    const clean = Array.isArray(data) ? [] : {};
    for (const [key, value] of Object.entries(data)) {
      if (SENSITIVE_KEYS.includes(key)) continue;
      clean[key] = typeof value === "object" ? strip(value) : value;
    }
    return clean;
  };
  
  return strip(plainObj);
};

module.exports = { stripSensitive };
