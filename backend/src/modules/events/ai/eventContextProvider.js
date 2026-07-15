// backend/src/modules/events/ai/eventContextProvider.js
//
// requiredContextKeys entry: "events" (see agentConfig.js).
// Fetches upcoming APPROVED events so the AI can recommend ones the
// user might care about. Reads Event directly (read-only analytics
// access — same exception AdminDashboard uses). Never writes.
//
// contextParams.category — optional filter; matches the event_recommend
// controller's ?category= query param so domain-specific filtering is
// possible without re-fetching on the Python side.

const { registerContextProvider } = require("../../ai/context/providerRegistry");
const Event = require("../models/Event");
const { EVENT_STATUS } = require("../constants/event.constants");

const normalizeLimit = (limit) => {
  const parsed = Number(limit);
  if (!Number.isFinite(parsed)) return 10;
  return Math.min(Math.max(Math.trunc(parsed), 1), 20);
};

registerContextProvider("events", async (userId, contextParams = {}) => {
  const { category, limit = 10 } = contextParams;
  const safeLimit = normalizeLimit(limit);

  const filter = {
    status: EVENT_STATUS.APPROVED,
    isDeleted: false,
    startTime: { $gte: new Date() }      // only future/upcoming events
  };

  if (category) filter.category = category;

  const events = await Event.find(filter)
    .select("title category tags startTime isVirtual targetRoles registrationCount capacity venue")
    .sort({ startTime: 1 })
    .limit(safeLimit)
    .lean();

  return {
    upcomingEvents: events.map((e) => ({
      id: e._id,
      title: e.title,
      category: e.category,
      tags: e.tags,
      startTime: e.startTime,
      isVirtual: e.isVirtual,
      targetRoles: e.targetRoles,
      registrationCount: e.registrationCount,
      spotsLeft: e.capacity != null ? Math.max(0, e.capacity - e.registrationCount) : null
    })),
    categoryFilter: category || null,
    count: events.length
  };
});
