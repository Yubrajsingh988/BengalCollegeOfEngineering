// backend/config/env.js
const dotenv = require("dotenv");

dotenv.config();

const REQUIRED_ENV_VARS = [
  "NODE_ENV",
  // PORT is intentionally excluded: Render/Railway inject $PORT automatically.
  // Locally it falls back to 8888 below.
  "MONGO_URI",
  "JWT_SECRET",
  "JWT_ACCESS_EXPIRES_IN",
  "JWT_REFRESH_SECRET",
  "JWT_REFRESH_EXPIRES_IN",
  "LOGIN_LOCK_TIME",
  "OTP_HASH_SECRET",
  "AI_SERVICE_URL",
  "AI_SERVICE_INTERNAL_KEY"
];

const normalizeEmailProvider = (provider) => provider.trim().toLowerCase();

const inferEmailProvider = () => {
  if (process.env.EMAIL_PROVIDER) {
    return normalizeEmailProvider(process.env.EMAIL_PROVIDER);
  }

  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    return "gmail";
  }

  if (process.env.RESEND_API_KEY) {
    return "resend";
  }

  return "gmail";
};

const EMAIL_PROVIDER = inferEmailProvider();
const EMAIL_PROVIDER_REQUIRED_ENV_VARS = {
  gmail: ["EMAIL_USER", "EMAIL_PASS"],
  resend: ["RESEND_API_KEY", "RESEND_FROM_EMAIL"]
};

const providerRequiredVariables = EMAIL_PROVIDER_REQUIRED_ENV_VARS[EMAIL_PROVIDER] || [];

const missingVariables = [...REQUIRED_ENV_VARS, ...providerRequiredVariables].filter(
  (key) => !process.env[key] || process.env[key].trim() === ""
);

if (!EMAIL_PROVIDER_REQUIRED_ENV_VARS[EMAIL_PROVIDER]) {
  console.error(`\nUnsupported EMAIL_PROVIDER: ${EMAIL_PROVIDER}\n`);
  process.exit(1);
}

if (missingVariables.length > 0) {
  console.error("\nMissing Environment Variables:\n");
  missingVariables.forEach((variable) => console.error(`   - ${variable}`));
  console.error("\nPlease update your .env file.\n");
  process.exit(1);
}

const env = {
  app: {
    nodeEnv: process.env.NODE_ENV,
    port: Number(process.env.PORT) || 8888
  },
  database: {
    mongoUri: process.env.MONGO_URI
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN
  },
  auth: {
    loginLockTime: Number(process.env.LOGIN_LOCK_TIME)
  },
  email: {
    provider: EMAIL_PROVIDER,
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
    fromEmail: process.env.EMAIL_FROM_EMAIL,
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT ? Number(process.env.EMAIL_PORT) : undefined,
    secure: process.env.EMAIL_SECURE === "true",
    resendApiKey: process.env.RESEND_API_KEY,
    resendFromEmail: process.env.RESEND_FROM_EMAIL,
    otpHashSecret: process.env.OTP_HASH_SECRET
  },
  ai: {
    serviceUrl: process.env.AI_SERVICE_URL,
    internalKey: process.env.AI_SERVICE_INTERNAL_KEY,
    timeoutMs: Number(process.env.AI_SERVICE_TIMEOUT_MS) || 15000
  }
};

module.exports = Object.freeze(env);
