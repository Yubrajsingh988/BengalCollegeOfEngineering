// backend/src/modules/feed/services/feedRecommendationInjector.js
//
// PHASE 3: takes an already-ranked page of real FeedPosts and
// interleaves "suggested job" cards, reusing the EXISTING Recommendation
// Engine (job.recommender.js) — Feed does not own any matching logic.
// If Recommendation's rules change, this file needs zero changes.
//
// Scoped to JOBS only. Recommendation only knows how to score Jobs
// today — "Suggested Community" / "Suggested Mentor" need their own
// scoring functions built in the Recommendation module FIRST; wire
// those in the same way once they exist, don't build ad-hoc scoring
// logic here just because Feed wants it.
//
// Fix 2: migrated from legacy services/matchScore.service.js +
// constants/scoreWeights.js to the new domains/job/job.recommender.js +
// domains/job/job.scoreWeights.js so feed uses the same live weights.
//
// Fix 4: removed buildLightCandidateContext (which hardcoded
// experienceMonths:0 and cgpa:null, causing feed match scores to
// always differ from the recommendation page). loadCandidateContext
// now loads the real candidate profile. Any failure silently returns
// the original posts (feed injection must never break the feed).

const Job = require("../../jobs/models/Job");
const { loadCandidateContext, calculateJobMatch } = require("../../recommendation/domains/job/job.recommender");
const {
  RECOMMENDATION_MIN_SCORE,
  MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION
} = require("../../recommendation/domains/job/job.scoreWeights");
const { FEED_INJECTION } = require("../constants/feed.constants");
const logger = require("../../../shared/logger/logger");

const loadJobPool = async () => {
  return Job.find({ status: "approved", isDeleted: false, isArchived: false })
    .sort({ createdAt: -1 })
    .limit(FEED_INJECTION.JOB_POOL_SCAN_LIMIT)
    .lean();
};

const toSuggestionCard = (job, match) => ({
  isRecommendation: true,     // frontend renders this as a distinct card style
  recommendationType: "job",
  _id: `rec_job_${job._id}`,  // synthetic — never collides with a real FeedPost ObjectId
  job: { _id: job._id, title: job.title, company: job.company, location: job.location },
  matchScore: match.finalScore,
  matchLabel: match.matchLabel,
  createdAt: new Date() // read-time card, not stored — always "fresh"
});

// Interleaves up to FEED_INJECTION.MAX_PER_PAGE suggestion cards,
// spaced FEED_INJECTION.INTERVAL posts apart. Fails SILENTLY on any
// error — recommendation injection enhances the feed, it must never
// be able to break it.
const injectRecommendations = async (posts, userId) => {
  try {
    // Fix 4: loadCandidateContext instead of the old buildLightCandidateContext
    // so feed scoring uses real CGPA / experience data — consistent with the
    // /recommendation/jobs page. Any profile-load failure safely falls back to
    // returning the unmodified posts (the .catch(() => null) below).
    const candidate = await loadCandidateContext(userId).catch(() => null);
    if (!candidate) return posts;
    if (!candidate.recommendationEnabled || candidate.profileCompletion < MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION) return posts;

    const jobPool = await loadJobPool();
    if (!jobPool.length) return posts;

    const scored = jobPool
      .map((job) => ({ job, match: calculateJobMatch(candidate, job) }))
      .filter((entry) => entry.match.eligible && entry.match.finalScore >= RECOMMENDATION_MIN_SCORE)
      .sort((a, b) => b.match.finalScore - a.match.finalScore)
      .slice(0, FEED_INJECTION.MAX_PER_PAGE);

    if (!scored.length) return posts;

    const result = [...posts];
    scored.forEach((entry, index) => {
      const insertAt = Math.min((index + 1) * FEED_INJECTION.INTERVAL, result.length);
      result.splice(insertAt, 0, toSuggestionCard(entry.job, entry.match));
    });

    return result;
  } catch (err) {
    logger.error(`[feedRecommendationInjector] Failed to inject recommendations: ${err.message}`);
    return posts;
  }
};

module.exports = { injectRecommendations };
