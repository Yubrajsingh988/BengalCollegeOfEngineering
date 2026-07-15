// backend/src/modules/recommendation/services/recommendationCache.service.js
//
// In-memory, per-process TTL cache for recommendation results.
// No Redis dependency exists in this project yet (checked package.json) —
// so this ships as a safe in-memory Map instead of forcing a new infra
// dependency. The public interface (get/set/invalidateForUser) is written
// so that swapping the internals for a real Redis client later is a
// change to THIS FILE ONLY — nothing in recommendation.service.js needs
// to change.
//
// Known limitation (documented on purpose): this cache is per-process.
// In a multi-instance deployment, each instance keeps its own cache, so
// invalidation only clears the instance that handled the write. This is
// an acceptable tradeoff for a short (2-5 min) TTL — worst case, a user
// sees a stale recommendation list for a few minutes on one instance.

const DEFAULT_TTL_MS = 3 * 60 * 1000; // 3 minutes

const store = new Map();

const buildKey = (userId, params = {}) => {
  const { page = 1, limit = 10, minScore = "default" } = params;
  return `rec:jobs:${userId}:${page}:${limit}:${minScore}`;
};

const get = (userId, params) => {
  const key = buildKey(userId, params);
  const entry = store.get(key);

  if (!entry) return null;

  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }

  return entry.value;
};

const set = (userId, params, value, ttlMs = DEFAULT_TTL_MS) => {
  const key = buildKey(userId, params);
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
};

// Called whenever a user's underlying profile/skills/education change
// (e.g. from buildSearchProfile.js) so stale recommendations don't linger.
// Since keys are composite (userId:page:limit:minScore), we sweep all
// keys with this userId's prefix rather than a single delete.
const invalidateForUser = (userId) => {
  const prefix = `rec:jobs:${userId}:`;
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
};

module.exports = {
  get,
  set,
  invalidateForUser
};