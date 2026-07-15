// backend/src/modules/recommendation/domains/mentor/mentor.eligibility.js
// New domain. Field names match modules/mentorship/models/MentorProfile.js
// and modules/mentorship/constants/mentor.constants.js exactly, so this
// plugs straight into whatever query already loads a MentorProfile doc —
// no schema changes needed.

const { runEligibilityRules } = require("../../core/eligibility.engine");

const isMentorAcceptingRequests = (mentorProfile) => {
  if (!mentorProfile) return false;
  // Matches MENTOR_STATUS.ACTIVE from mentor.constants.js
  return mentorProfile.mentorStatus === "active";
};

const isMentorVerified = (mentorProfile) => {
  // Matches VERIFICATION_STATUS.VERIFIED from mentor.constants.js
  return mentorProfile?.verificationStatus === "verified";
};

const isMentorPubliclyVisible = (mentorProfile) => {
  return mentorProfile?.profileVisibility === "public";
};

// "Can this mentor accept a new mentee right now?" — has at least one
// availability slot defined. Actual slot-vs-existing-session-conflict
// check stays in mentorship module's own booking logic; recommendation
// only needs to know a mentor isn't fully closed off.
const hasAnyAvailability = (mentorProfile) => {
  return Array.isArray(mentorProfile?.availability) && mentorProfile.availability.length > 0;
};

// Candidate shouldn't be recommended their own mentor profile (faculty/
// alumni who are also browsing mentors) — same-user edge case.
const isNotSelfMentor = (candidate, mentorProfile) => {
  if (!candidate?.userId || !mentorProfile?.userId) return true;
  return String(candidate.userId) !== String(mentorProfile.userId);
};

const MENTOR_ELIGIBILITY_RULES = [
  {
    check: (_candidate, mentorProfile) => isMentorAcceptingRequests(mentorProfile),
    reason: "This mentor is not currently accepting requests"
  },
  {
    check: (_candidate, mentorProfile) => isMentorVerified(mentorProfile),
    reason: "This mentor's profile is still pending verification"
  },
  {
    check: (_candidate, mentorProfile) => isMentorPubliclyVisible(mentorProfile),
    reason: "This mentor's profile is not publicly visible"
  },
  {
    check: (_candidate, mentorProfile) => hasAnyAvailability(mentorProfile),
    reason: "This mentor has no available time slots right now"
  },
  {
    check: (candidate, mentorProfile) => isNotSelfMentor(candidate, mentorProfile),
    reason: "You cannot be recommended your own mentor profile"
  }
];

const checkEligibility = (candidate = {}, mentorProfile) =>
  runEligibilityRules(candidate, mentorProfile, MENTOR_ELIGIBILITY_RULES);

module.exports = {
  isMentorAcceptingRequests,
  isMentorVerified,
  isMentorPubliclyVisible,
  hasAnyAvailability,
  isNotSelfMentor,
  checkEligibility
};