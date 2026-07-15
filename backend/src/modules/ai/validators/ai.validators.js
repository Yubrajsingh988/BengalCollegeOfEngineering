// backend/src/modules/ai/validators/ai.validators.js
//
// UPDATED (Phase 3): `query` field add kiya schema me — search_intent
// ko iski zaroorat hai. `question` career_assistant ke liye already
// tha. Dono optional hain kyunki resume-review route isi schema se
// nahi guzarta (route-level pe validateAskAgent lagaya hi nahi gaya
// resume-review pe — dekho ai.routes.js).
const Joi = require("joi");
const ApiError = require("../../../shared/errors/ApiError");
const agentConfig = require("../agentConfig");

// Agent names are driven by agentConfig.js (single source of truth) —
// Joi.valid() list is built from its keys so a new agent registered in
// Phase 4+ is automatically accepted here without touching this file.
const askAgentSchema = Joi.object({
  question: Joi.string().trim().min(1).max(1000).optional(),
  query: Joi.string().trim().min(1).max(300).optional()
});

const validateAgentName = (req, res, next) => {
  const agentName = req.params.agentName;
  const validAgents = Object.keys(agentConfig);
  if (!validAgents.includes(agentName)) {
    return next(ApiError.badRequest(`Unknown AI agent "${agentName}". Valid agents: ${validAgents.join(", ")}`));
  }
  next();
};

const validateAskAgent = (req, res, next) => {
  const { error, value } = askAgentSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) return next(ApiError.badRequest(error.details.map((d) => d.message).join(", ")));
  req.body = value;
  next();
};

module.exports = { validateAgentName, validateAskAgent };