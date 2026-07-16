// backend/src/modules/recommendation/validators/recommendation.validator.js
const Joi = require("joi");
const ApiError = require("../../../shared/errors/ApiError");

const recommendationQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  minScore: Joi.number().min(0).max(100).empty('').optional(),
  refresh: Joi.string().valid("true", "false").optional()
});

const mentorRecommendationQuerySchema = recommendationQuerySchema;
const learningRecommendationQuerySchema = recommendationQuerySchema;

const jobMatchParamsSchema = Joi.object({
  jobId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({ "string.pattern.base": "Invalid jobId format" })
});

const validateQuery = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.query, { abortEarly: false, stripUnknown: true });
  if (error) {
    return next(ApiError.badRequest(error.details.map((d) => d.message).join(", ")));
  }
  req.query = value;
  next();
};

const validateRecommendationQuery = validateQuery(recommendationQuerySchema);
const validateMentorRecommendationQuery = validateQuery(mentorRecommendationQuerySchema);
const validateLearningRecommendationQuery = validateQuery(learningRecommendationQuerySchema);

const validateJobMatchParams = (req, res, next) => {
  const { error, value } = jobMatchParamsSchema.validate(req.params, { abortEarly: false, stripUnknown: true });
  if (error) {
    return next(ApiError.badRequest(error.details.map((d) => d.message).join(", ")));
  }
  req.params = value;
  next();
};

module.exports = {
  validateRecommendationQuery,
  validateMentorRecommendationQuery,
  validateLearningRecommendationQuery,
  validateJobMatchParams
};
