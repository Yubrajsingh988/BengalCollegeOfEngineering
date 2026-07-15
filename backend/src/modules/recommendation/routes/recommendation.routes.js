// backend/src/modules/recommendation/routes/recommendation.routes.js
const express = require("express");
const router = express.Router();

const {
  getRecommendedJobsController,
  getJobMatchController,
  getRecommendedMentorsController,
  getRecommendedLearningController
} = require("../controllers/recommendation.controller");
const authenticate = require("../../../shared/middlewares/auth.middleware");
const {
  validateRecommendationQuery,
  validateMentorRecommendationQuery,
  validateLearningRecommendationQuery,
  validateJobMatchParams
} = require("../validators/recommendation.validator");
const { allowRoles } = require("../../../shared/middlewares/roleMiddleware");

// All recommendation routes are self-only: a candidate can only ever
// fetch recommendations/match-scores for themselves (req.user.id), never
// for another userId. No :userId param exists anywhere in this router
// on purpose.

// GET /recommendation/jobs?page=&limit=&minScore=&refresh=
router.get("/jobs", authenticate, allowRoles("student", "alumni"), validateRecommendationQuery, getRecommendedJobsController);

// GET /recommendation/jobs/:jobId
router.get("/jobs/:jobId", authenticate, allowRoles("student", "alumni"), validateJobMatchParams, getJobMatchController);

// GET /recommendation/mentors?page=&limit=&minScore=
router.get(
  "/mentors",
  authenticate,
  allowRoles("student", "alumni"),
  validateMentorRecommendationQuery,
  getRecommendedMentorsController
);

// GET /recommendation/learning?page=&limit=&minScore=
router.get(
  "/learning",
  authenticate,
  allowRoles("student", "alumni"),
  validateLearningRecommendationQuery,
  getRecommendedLearningController
);

module.exports = router;
