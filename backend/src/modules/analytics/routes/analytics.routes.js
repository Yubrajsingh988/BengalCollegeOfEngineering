// backend/src/modules/analytics/routes/analytics.routes.js
const express = require("express");
const router = express.Router();

const authMiddleware = require("../../../shared/middlewares/auth.middleware");
const { allowRoles } = require("../../../shared/middlewares/roleMiddleware");
const { aiLimiter } = require("../../../shared/security/rateLimiters"); // reused — cheap reads, but still per-user throttled

const { validateTrendsQuery } = require("../validators/analytics.validators");
const { getMyAnalyticsController } = require("../controllers/userAnalytics.controller");
const { getTrendsController } = require("../controllers/adminAnalytics.controller");

router.use(authMiddleware);

// Every authenticated user — their own Career Score + breakdown.
router.get("/me", getMyAnalyticsController);

// Admin-only — platform-wide time-series trends.
router.get("/admin/trends", allowRoles("admin"), aiLimiter, validateTrendsQuery, getTrendsController);

module.exports = router;
