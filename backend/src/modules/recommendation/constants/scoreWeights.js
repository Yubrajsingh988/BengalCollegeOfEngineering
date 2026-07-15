// backend/src/modules/recommendation/constants/scoreWeights.js

// Total must always sum to 100. Product/business logic badalne par
// sirf yahi file touch karni hai — baaki koi file me hardcoded % nahi hai.
//
// Phase 1 upgrade: requiredSkills/preferredSkills/resume/projects/
// experience/education thoda kam kiye gaye taaki do naye dimensions ke
// liye room bane — careerGoalAlignment (candidate ka declared career
// goal job se kitna match karta hai) aur activityScore (platform par
// candidate ka engagement — learning/jobs/mentorship/events se). Ye
// vision-doc ke "UIP -> Recommendation -> Learning + Mentorship -> Jobs"
// journey ko score me convert karta hai, sirf static resume-match nahi.
const SCORE_WEIGHTS = Object.freeze({
  requiredSkills: 32,
  preferredSkills: 8,
  resume: 10,
  projects: 12,
  experience: 8,
  education: 8,
  careerGoalAlignment: 12,
  activityScore: 10
});

const TOTAL_WEIGHT = Object.values(SCORE_WEIGHTS).reduce(
  (sum, weight) => sum + weight,
  0
);

if (TOTAL_WEIGHT !== 100) {
  // Fail fast at boot time agar kisi ne weights galat set kar diye
  throw new Error(
    `SCORE_WEIGHTS must sum to 100, currently sums to ${TOTAL_WEIGHT}`
  );
}

// Is threshold se neeche score wali jobs "recommended" list me nahi
// dikhengi (eligible hone ke bawajood) — sirf noise filter karta hai
const RECOMMENDATION_MIN_SCORE = 50;

// Isse upar match ko "Strong Match" label milta hai (MATCH_LABELS me use hota hai)
const STRONG_MATCH_SCORE = 75;

// Jab tak profile itna complete na ho, recommendations unlock nahi hongi
const MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION = 60;

// Agar job ko koi minimum experience nahi chahiye, to experience category
// full marks deta hai (candidate ko punish nahi karta uski wajah se jo job maangta hi nahi)
const EXPERIENCE_NOT_REQUIRED_SCORE = 100;

// Career goal ka koi hard "not specified" penalty nahi — neutral rakha
// gaya hai taaki jinhone career goal set nahi kiya unko unfairly punish
// na kare peers ke against jinhone kiya hai.
const CAREER_GOAL_NOT_SPECIFIED_SCORE = 60;

// activityStats snapshot missing hone par (UserStatistics abhi tak
// nightly cron se recompute hi nahi hui iss user ke liye) — neutral-low,
// na 0 (naya user ko punish na kare) na 100 (unverified assumption na kare).
const ACTIVITY_STATS_MISSING_SCORE = 50;

const MATCH_LABELS = Object.freeze([
  { min: 85, label: "Excellent Match" },
  { min: STRONG_MATCH_SCORE, label: "Strong Match" },
  { min: RECOMMENDATION_MIN_SCORE, label: "Good Match" },
  { min: 25, label: "Partial Match" },
  { min: 0, label: "Weak Match" }
]);

// ── BUG FIX ──
// recommendation.service.js ke loadCandidateJobPool() me
// `.limit(RECOMMENDATION_SCAN_LIMIT)` call hota hai, lekin ye constant
// yahan export hi nahi ho raha tha. Result: .limit(undefined) = no limit
// = har recommendation request pe SAARI approved jobs scan hoti thi,
// bina kisi cap ke. Ye exactly wahi safety cap hai jo missing tha.
const RECOMMENDATION_SCAN_LIMIT = 300;

module.exports = {
  SCORE_WEIGHTS,
  RECOMMENDATION_MIN_SCORE,
  STRONG_MATCH_SCORE,
  MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION,
  EXPERIENCE_NOT_REQUIRED_SCORE,
  CAREER_GOAL_NOT_SPECIFIED_SCORE,
  ACTIVITY_STATS_MISSING_SCORE,
  MATCH_LABELS,
  RECOMMENDATION_SCAN_LIMIT
};