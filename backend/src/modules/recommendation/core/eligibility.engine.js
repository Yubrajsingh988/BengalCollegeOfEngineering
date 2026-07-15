// backend/src/modules/recommendation/core/eligibility.engine.js
// Domain-agnostic eligibility runner. A domain (job/mentor/learning/...)
// defines its own list of { check(candidate, target) -> boolean, reason }
// rules; this file just runs them and collects failures.
//
// UPGRADE: `reason` can now be a STRING (unchanged, static message) OR a
// FUNCTION (candidate, target) => string (dynamic message). This restores
// the original eligibility.service.js's ability to say "Minimum CGPA
// required is 7.5" instead of a generic "CGPA requirement not met" — the
// original reconstruction lost this because the first version of this
// engine only supported static strings.

const resolveReason = (reason, candidate, target) => {
  if (typeof reason === "function") {
    try {
      return reason(candidate, target);
    } catch (err) {
      // A reason-function throwing must not crash the whole eligibility
      // check — fall back to a generic message rather than 500-ing.
      return "This item does not meet an eligibility requirement.";
    }
  }
  return reason;
};

const runEligibilityRules = (candidate = {}, target, rules = []) => {
  const reasons = [];

  rules.forEach(({ check, reason }) => {
    let passed = false;
    try {
      passed = Boolean(check(candidate, target));
    } catch (err) {
      // A rule throwing (e.g. malformed target document) must not crash
      // the whole recommendation scan — treat it as "not eligible" and
      // surface a generic reason rather than 500-ing the request.
      passed = false;
    }
    if (!passed) {
      reasons.push(resolveReason(reason, candidate, target));
    }
  });

  return {
    eligible: reasons.length === 0,
    reasons
  };
};

module.exports = {
  runEligibilityRules
};