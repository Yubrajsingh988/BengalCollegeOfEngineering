// backend/src/modules/recommendation/repositories/mentorPool.repository.js
//
// Wraps every DB read in mentor.recommender.js's loadMentorPool(). The
// review-stats aggregate is kept as its own exported function so it can
// be reused/tested independently of the mentor listing query itself.

const MentorProfile = require("../../mentorship/models/MentorProfile");
const MentorReview = require("../../mentorship/models/MentorReview");

const DEFAULT_SCAN_LIMIT = 200;

const findActiveMentorProfiles = (scanLimit = DEFAULT_SCAN_LIMIT) =>
  MentorProfile.find({
    mentorStatus: "active",
    verificationStatus: "verified",
    profileVisibility: "public"
  })
    .sort({ rating: -1, reviewCount: -1, totalSessions: -1, createdAt: -1 })
    .limit(scanLimit)
    .lean();

// mentorUserIds must be MentorProfile.userId values (MentorReview.mentorId
// refs User, matching that field) — same join key mentor.recommender.js
// already relies on.
const findMentorReviewStats = (mentorUserIds = []) => {
  if (mentorUserIds.length === 0) return Promise.resolve([]);

  return MentorReview.aggregate([
    { $match: { mentorId: { $in: mentorUserIds } } },
    { $group: { _id: "$mentorId", rating: { $avg: "$rating" }, reviewCount: { $sum: 1 } } }
  ]);
};

// Convenience aggregate matching mentor.recommender.js's loadMentorPool()
// exactly — merges live review stats onto each mentor profile so
// mentor.rating/reviewCount are always fresh, not whatever stale
// snapshot (if any) lives on the MentorProfile document itself.
const loadMentorPoolWithReviewStats = async (scanLimit = DEFAULT_SCAN_LIMIT) => {
  const mentors = await findActiveMentorProfiles(scanLimit);

  const mentorUserIds = mentors.map((mentor) => mentor.userId).filter(Boolean);
  if (mentorUserIds.length === 0) return mentors;

  const reviewStats = await findMentorReviewStats(mentorUserIds);
  const statsByMentorId = new Map(reviewStats.map((stat) => [String(stat._id), stat]));

  return mentors.map((mentor) => {
    const stats = statsByMentorId.get(String(mentor.userId));
    if (!stats) return mentor;
    return {
      ...mentor,
      rating: Math.round(Number(stats.rating || 0) * 10) / 10,
      reviewCount: Number(stats.reviewCount || 0)
    };
  });
};

module.exports = {
  findActiveMentorProfiles,
  findMentorReviewStats,
  loadMentorPoolWithReviewStats
};