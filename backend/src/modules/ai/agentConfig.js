module.exports = {
  dummy:             { endpoint: "/ai/dummy",              requiredContextKeys: [] },
  career_assistant:  { endpoint: "/ai/career-assistant",   requiredContextKeys: ["profile", "resume"] },
  resume_review:     { endpoint: "/ai/resume-review",      requiredContextKeys: ["resume"] },
  search_intent:     { endpoint: "/ai/search-intent",      requiredContextKeys: [] },
  job_match:         { endpoint: "/ai/job-match",          requiredContextKeys: ["jobMatch"] },
  learning_path:     { endpoint: "/ai/learning-path",      requiredContextKeys: ["learning"] },
  mentor_match:      { endpoint: "/ai/mentor-match",       requiredContextKeys: ["mentors"] },
  // Phase 5 additions
  event_recommend:   { endpoint: "/ai/event-recommend",    requiredContextKeys: ["events"] },
  community_recommend: { endpoint: "/ai/community-recommend", requiredContextKeys: ["communities"] },
  spam_check:        { endpoint: "/ai/spam-check",         requiredContextKeys: ["feedPost"] },
  // Analytics addition — narrates the already-computed, config-driven
  // Career Score. requiredContextKeys: ["userStatistics"] is served by
  // modules/analytics/ai/userStatisticsContextProvider.js (registered
  // in bootstrap.js). Deliberately reads the aggregated cache, never
  // raw AnalyticsEvent logs — same "AI never reads raw database" rule
  // job_match's jobMatch context already follows.
  career_insight:    { endpoint: "/ai/career-insight",     requiredContextKeys: ["userStatistics"] }
};
