// backend/config/careerScore.config.js
//
// Career Score weights + caps live here, NOT inside careerScore.service.js.
// If placement cell wants to reweight (e.g. Learning 20 -> 30), this is the
// only file that changes — careerScore.service.js and every caller stays
// untouched. Weights must sum to 100; validated at module load so a typo
// fails loudly at boot instead of silently producing a wrong score.

const weights = {
  profileCompletion: 20,
  skillsVerified: 15,
  resumeScore: 15,
  learningHours: 20,
  jobsApplied: 15,
  mentorshipSessions: 10,
  eventsAttended: 5
};

// Caps define "what counts as 100% for this dimension" — e.g. 40 learning
// hours = full marks on that slice, not literally 100 hours needed.
const caps = {
  skillsVerifiedMax: 15,      // 15 verified skills = full marks
  learningHoursMax: 40,
  jobsAppliedMax: 10,
  mentorshipSessionsMax: 5,
  eventsAttendedMax: 5
};

const totalWeight = Object.values(weights).reduce((sum, w) => sum + w, 0);
if (totalWeight !== 100) {
  // Fail at boot, not silently at runtime with a score that never reaches 100.
  throw new Error(
    `careerScore.config.js: weights must sum to 100, got ${totalWeight}. Fix the config before starting the server.`
  );
}

module.exports = { weights, caps };
