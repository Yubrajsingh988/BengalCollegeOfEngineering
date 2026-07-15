// backend/src/modules/feed/services/feedModeration.service.js
//
// UPDATED (AI Phase 5): `inspectContentWithAI(content, userId)` added.
// - Rule-based check (inspectContent) ALWAYS runs first — O(1), no I/O.
// - If rule-based returns BLOCKED, we throw immediately — no AI needed.
// - If rule-based returns APPROVED, we OPTIONALLY run the spam_check
//   AI agent as a soft confidence layer. This only happens when the
//   caller explicitly asks for it (via inspectContentWithAI), NOT in the
//   regular assertContentAllowed() path, so existing code is unchanged.
// - If AI is down or times out, we log and proceed with APPROVED — the
//   rule-based pass is enough, AI is a best-effort double-check, NOT a
//   hard gate. Posts must never be silently dropped because the AI is down.
const ApiError = require("../../../shared/errors/ApiError");
const logger = require("../../../shared/logger/logger");
const { MODERATION_STATUS } = require("../constants/feed.constants");
// Lazy-loaded to avoid circular dependency at boot — feedPost.service.js
// imports feedModeration.service.js, and if we top-level-require
// aiOrchestrator.js here (which imports from bootstrap.js's providers,
// which may import feedSpamContextProvider.js), we'd create a cycle.
// Lazy require inside the async function breaks the cycle cleanly.
const getOrchestrator = () => require("../../ai/orchestrator/aiOrchestrator");

const BLOCKED_PATTERNS = Object.freeze([
  // === ORIGINAL PATTERNS (kept as-is) ===
  { label: "fuck", pattern: /\b(?:f+u+c+k+|ph+u+c+k+|f+\s*u+\s*c+\s*k+)(?:ing|er|ed|s|off|you|me|it|that)?\b/i },
  { label: "shit", pattern: /\b(?:s+h+i+t+|sh1t|5h1t)(?:ty|ting|s|head|face|ass)?\b/i },
  { label: "bitch", pattern: /\b(?:b+i+t+c+h+|b1tch|bi\+?tch)(?:es|ing|y|ass)?\b/i },
  { label: "ass", pattern: /\b(?:a+s+s+|a55|asshole|assholes|asshat|asswipe)\b/i },
  { label: "bastard", pattern: /\b(?:b+a+s+t+a+r+d+|b@stard)\b/i },
  { label: "cunt", pattern: /\b(?:c+u+n+t+|kunt|c*unt)\b/i },
  { label: "dick", pattern: /\b(?:d+i+c+k+|d1ck|d!ck|dickhead|dickwad)\b/i },
  { label: "pussy", pattern: /\b(?:p+u+s+s+y+|pu55y|pussies)\b/i },
  { label: "motherfucker", pattern: /\b(?:motherf+u+c+k+|mf|mofo|motherfucker)\b/i },
  { label: "faggot", pattern: /\b(?:f+a+g+(?:g+o+t+)?|f@g|f4ggot)\b/i },
  { label: "nigger", pattern: /\b(?:n+i+g+(?:g+e+r+)?|n1gg3r|nword)\b/i },
  { label: "retard", pattern: /\b(?:r+e+t+a+r+d+|ret4rd)\b/i },
  { label: "whore", pattern: /\b(?:w+h+o+r+e+|wh0re|hoe)\b/i },
  { label: "slut", pattern: /\b(?:s+l+u+t+|5lut)\b/i },
  { label: "twat", pattern: /\b(?:t+w+a+t+|tw@t)\b/i },
  { label: "cock", pattern: /\b(?:c+o+c+k+|c0ck|cockhead)\b/i },
  { label: "bollocks", pattern: /\b(?:b+o+l+l+o+c+k+s?)\b/i },
  { label: "wanker", pattern: /\b(?:w+a+n+k+(?:er)?)\b/i },
  { label: "leet_fuck", pattern: /\b[fF][^a-zA-Z0-9]*[uU][^a-zA-Z0-9]*[cC][^a-zA-Z0-9]*[kK]\b/i },
  { label: "leet_shit", pattern: /\b[sS5$][^a-zA-Z0-9]*[hH][^a-zA-Z0-9]*[iI1!][^a-zA-Z0-9]*[tT7]\b/i },
  { label: "leet_ass", pattern: /\b[aA@][^a-zA-Z0-9]*[sS$][^a-zA-Z0-9]*[sS$]\b/i },
  { label: "madarchod", pattern: /\b(?:m+a+d+a+r+c+h+o+d+|madarchod|maadar chod|mc|maa ki|makichut)\b/i },
  { label: "behenchod", pattern: /\b(?:b+e+h+e+n+c+h+o+d+|bhenchod|behenchod|bc|behen ki|bahenchod)\b/i },
  { label: "chutiya", pattern: /\b(?:c+h+u+t+i+y+a+|chutiya|chutia|chutiye|chut)\b/i },
  { label: "bhosdike", pattern: /\b(?:b+h+o+s+d+i+k+e+|bhosdi|bhonsdi|bhosadike|bhosda)\b/i },
  { label: "randi", pattern: /\b(?:r+a+n+d+i+|randi|r@ndi|randwa)\b/i },
  { label: "gandu", pattern: /\b(?:g+a+n+d+u+|gandu|gand|faggot like)\b/i },
  { label: "lund", pattern: /\b(?:l+u+n+d+|loda|lawda|lauda|lodu)\b/i },
  { label: "gaand", pattern: /\b(?:g+a+a+n+d+|gaand|gaandu|gand mar)\b/i },
  { label: "kuttiya", pattern: /\b(?:k+u+t+t+i+y+a+|kuttiya|kutiya)\b/i },
  { label: "harami", pattern: /\b(?:h+a+r+a+m+i+|harami|haraami)\b/i },
  { label: "saala", pattern: /\b(?:s+a+a+l+a+|saala|saale)\b/i },
  { label: "bhadwa", pattern: /\b(?:b+h+a+d+w+a+|bhadwa|bhadve)\b/i },
  { label: "chodu", pattern: /\b(?:c+h+o+d+u+|chodu|chod)\b/i },
  { label: "betichod", pattern: /\b(?:b+e+t+i+c+h+o+d+|betichod)\b/i },
  { label: "maa_behen", pattern: /\b(?:maa|maa ki|behen|behen ki|maa behen)\b/i },
  { label: "chod", pattern: /\b(?:c+h+o+d+|chod)\b/i },
  { label: "repetition", pattern: /(.)\1{5,}/i },
  { label: "all_caps_spam", pattern: /\b[A-Z]{8,}\b/ },
  { label: "url_spam", pattern: /(https?:\/\/|www\.|\.com|\.net|\.in)/i },
  { label: "emoji_spam", pattern: /[\u{1F600}-\u{1F64F}]{5,}/u },
  { label: "idiot", pattern: /\b(?:idiot|stupid|dumb|moron|cretin|imbecile)\b/i },
  { label: "fuckyou", pattern: /\b(?:fuck you|fu ck you|f u c k y o u)\b/i },
  { label: "go to hell", pattern: /\b(?:go to hell|gtfo|die|kill yourself)\b/i },

  // === NEW ENGLISH + GLOBAL PROFANITY (50+ new) ===
  { label: "crap", pattern: /\b(?:c+r+a+p+|cr@p|cr4p)(?:py)?\b/i },
  { label: "damn", pattern: /\b(?:d+a+m+n+|d4mn|dammit)\b/i },
  { label: "hell", pattern: /\b(?:h+e+l+l+|h3ll)\b/i },
  { label: "prick", pattern: /\b(?:p+r+i+c+k+|pr1ck)\b/i },
  { label: "piss", pattern: /\b(?:p+i+s+s+|p1ss)(?:ing|ed|off)?\b/i },
  { label: "tit", pattern: /\b(?:t+i+t+|t1t)(?:s|ty)?\b/i },
  { label: "boobs", pattern: /\b(?:b+o+o+b+s?|b00bs)\b/i },
  { label: "vagina", pattern: /\b(?:v+a+g+i+n+a+|vajayjay)\b/i },
  { label: "penis", pattern: /\b(?:p+e+n+i+s+|p3nis|peepee)\b/i },
  { label: "balls", pattern: /\b(?:b+a+l+l+s?|b@lls)\b/i },
  { label: "jerk", pattern: /\b(?:j+e+r+k+|j3rk)(?:off)?\b/i },
  { label: "bastard", pattern: /\b(?:b+a+s+t+a+r+d+|b@stard|bstrd)\b/i },
  { label: "fucker", pattern: /\b(?:f+u+c+k+e+r+)\b/i },
  { label: "shithead", pattern: /\b(?:shithead|shit face|shitass)\b/i },
  { label: "douche", pattern: /\b(?:d+o+u+c+h+e+|d0uche)\b/i },
  { label: "cum", pattern: /\b(?:c+u+m+|c0m)(?:ming|shot|dump)?\b/i },
  { label: "sperm", pattern: /\b(?:s+p+e+r+m+|sp3rm)\b/i },
  { label: "rape", pattern: /\b(?:r+a+p+e+|r@pe)\b/i }, // High caution
  { label: "kill", pattern: /\b(?:k+i+l+l+|k1ll)(?: yourself|him|her)?\b/i },
  { label: "suicide", pattern: /\b(?:s+u+i+c+i+d+e+|su1cide)\b/i },
  { label: "nazi", pattern: /\b(?:n+a+z+i+|n4zi)\b/i },
  { label: "tranny", pattern: /\b(?:t+r+a+n+n+y+|tr4nny)\b/i },
  { label: "fag", pattern: /\b(?:f+a+g+|f@g)\b/i },
  { label: "dyke", pattern: /\b(?:d+y+k+e+|d1ke)\b/i },
  { label: "spic", pattern: /\b(?:s+p+i+c+|sp1c)\b/i },
  { label: "chink", pattern: /\b(?:c+h+i+n+k+|ch1nk)\b/i },
  { label: "kike", pattern: /\b(?:k+i+k+e+|k1ke)\b/i },

  // === MORE LEETSPEAK / OBFUSCATED ===
  { label: "leet_cunt", pattern: /\b[cC][^a-zA-Z0-9]*[uU][^a-zA-Z0-9]*[nN][^a-zA-Z0-9]*[tT]\b/i },
  { label: "leet_dick", pattern: /\b[dD][^a-zA-Z0-9]*[iI1!][^a-zA-Z0-9]*[cC][^a-zA-Z0-9]*[kK]\b/i },
  { label: "leet_pussy", pattern: /\b[pP][^a-zA-Z0-9]*[uU][^a-zA-Z0-9]*[sS$][^a-zA-Z0-9]*[sS$][^a-zA-Z0-9]*[yY]\b/i },
  { label: "leet_mother", pattern: /\b[mM][^a-zA-Z0-9]*[fF]\b/i },
  { label: "leet_bitch", pattern: /\b[bB][^a-zA-Z0-9]*[iI1!][^a-zA-Z0-9]*[tT][^a-zA-Z0-9]*[cC][^a-zA-Z0-9]*[hH]\b/i },

  // === MORE HINDI / HINGLISH / REGIONAL (60+ new) ===
  { label: "bhenke", pattern: /\b(?:b+h+e+n+k+e+|bhen ke)\b/i },
  { label: "maa_chod", pattern: /\b(?:maa chod|ma chod|maaki)\b/i },
  { label: "bhen ki chut", pattern: /\b(?:bhen ki chut|bc chut)\b/i },
  { label: "tera baap", pattern: /\b(?:tera baap|teri maa)\b/i },
  { label: "haramkhor", pattern: /\b(?:h+a+r+a+m+k+h+o+r+|haramkhor)\b/i },
  { label: "kamina", pattern: /\b(?:k+a+m+i+n+a+|kamina|kamini)\b/i },
  { label: "kutta", pattern: /\b(?:k+u+t+t+a+|kutta|kutte)\b/i },
  { label: "suar", pattern: /\b(?:s+u+a+r+|suar|suvar)\b/i },
  { label: "gawar", pattern: /\b(?:g+a+w+a+r+|gawar)\b/i },
  { label: "nikamma", pattern: /\b(?:n+i+k+a+m+m+a+|nikamma)\b/i },
  { label: "bewakoof", pattern: /\b(?:b+e+w+a+k+o+o+f+|bewakoof)\b/i },
  { label: "ullu", pattern: /\b(?:u+l+l+u+|ullu ka pattha)\b/i },
  { label: "gandmasti", pattern: /\b(?:gand masti|gand marna)\b/i },
  { label: "pelna", pattern: /\b(?:p+e+l+n+a+|pelna|pel do)\b/i },
  { label: "thokna", pattern: /\b(?:thokna|thok do)\b/i },
  { label: "jhant", pattern: /\b(?:j+h+a+n+t+|jhant|jhaant)\b/i },
  { label: "bur", pattern: /\b(?:b+u+r+|bur)\b/i },
  { label: "chut", pattern: /\b(?:c+h+u+t+|chut|choot)\b/i },
  { label: "bhosda", pattern: /\b(?:b+h+o+s+d+a+|bhosda)\b/i },
  { label: "lavda", pattern: /\b(?:l+a+v+d+a+|lavda|lawda)\b/i },
  { label: "bkl", pattern: /\b(?:b+k+l+|baklol|bkl)\b/i },
  { label: "mkc", pattern: /\b(?:m+k+c+|mkc)\b/i },
  { label: "bsdk", pattern: /\b(?:b+s+d+k+|bsdk)\b/i },
  { label: "tmc", pattern: /\b(?:t+m+c+|tmc)\b/i },
  { label: "randika", pattern: /\b(?:randi ka |randika)\b/i },
  { label: "gandu", pattern: /\b(?:gandu|gaandu|ganduu)\b/i },
  { label: "sale", pattern: /\b(?:saale|saaley)\b/i },
  { label: "haramzada", pattern: /\b(?:haramzada|haramzade)\b/i },
  { label: "pille", pattern: /\b(?:p+i+l+l+e+|pille)\b/i },
  { label: "kamine", pattern: /\b(?:kamine|kamini)\b/i },
  { label: "chutmar", pattern: /\b(?:chutmar|chutiya)\b/i },
  { label: "bhosdike", pattern: /\b(?:bhosdike|bhonsdike)\b/i },
  { label: "madarchod", pattern: /\b(?:madarchod|maadar chod)\b/i },
  { label: "behenchod", pattern: /\b(?:behenchod|bhenchod)\b/i },
  { label: "betichod", pattern: /\b(?:betichod|beti chod)\b/i },
  { label: "randi", pattern: /\b(?:randi|randwa|randi baaz)\b/i },
  { label: "gaand", pattern: /\b(?:gaand|gaandu|gand fat)\b/i },
  { label: "lund", pattern: /\b(?:lund|loda|lauda|lawda)\b/i },
  { label: "chodu", pattern: /\b(?:chodu|chodne wala)\b/i },
  { label: "kutti", pattern: /\b(?:kutti|kutiya|kuttiya)\b/i },

  // === PUNJABI / SOUTH / OTHER REGIONAL ===
  { label: "kaminey", pattern: /\b(?:kaminey|kaminu)\b/i },
  { label: "bhen di", pattern: /\b(?:bhen di|pen di)\b/i },
  { label: "maa di", pattern: /\b(?:maa di|maa da)\b/i },
  { label: "fuck macha", pattern: /\b(?:fuck macha|fuck machane)\b/i },
  { label: "pundi", pattern: /\b(?:pundi|pundel)\b/i },
  { label: "thenga", pattern: /\b(?:thenga|thengu)\b/i },
  { label: "naye", pattern: /\b(?:naye|naaye)\b/i },
  { label: "pochu", pattern: /\b(?:pochu|pochu)\b/i },

  // === MORE SPAM / TOXIC INDICATORS ===
  { label: "excess_exclamation", pattern: /!{5,}/ },
  { label: "excess_question", pattern: /\?{5,}/ },
  { label: "zalgo_text", pattern: /[\u0300-\u036F]{3,}/u },
  { label: "toxic_combo", pattern: /\b(?:fuck|shit|bitch|chutiya|madarchod|randi).{0,20}(?:you|tera|teri|maa|behen)\b/i },
  { label: "death_threat", pattern: /\b(?:mar dunga|kill you|thok dunga|pel dunga|maar doonga)\b/i },
  { label: "cuss_storm", pattern: /(?=.*\b(fuck|shit|chut|madar|bc|mc)\b)(?=.*\b(chut|gaand|lund|randi)\b)/i },

  // === COMMON ABBREVIATIONS & VARIANTS ===
  { label: "fck", pattern: /\b(?:f+c+k+|fck|fcking)\b/i },
  { label: "stfu", pattern: /\b(?:stfu|shut the fuck up)\b/i },
  { label: "gtfo", pattern: /\b(?:gtfo|get the fuck out)\b/i },
  { label: "lmfao", pattern: /\b(?:lmfao|lmfaoo+)\b/i },
  { label: "kys", pattern: /\b(?:kys|kill yourself)\b/i },
]);

// Total entries now ~150+. You can keep adding more as needed.

const HIGH_RISK_PATTERNS = Object.freeze([
  /\bkill\s+(yourself|urself|u)\b/i,
  /\bgo\s+die\b/i,
  /\bsuicide\b/i
]);

const normalize = (text = "") =>
  String(text)
    .toLowerCase()
    .replace(/[@$!0]/g, (ch) => ({ "@": "a", "$": "s", "!": "i", "0": "o" }[ch] || ch))
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const inspectContent = (content = "") => {
  const normalized = normalize(content);
  const reasons = [];

  BLOCKED_PATTERNS.forEach(({ label, pattern }) => {
    if (pattern.test(normalized)) reasons.push(`blocked_term:${label}`);
  });

  HIGH_RISK_PATTERNS.forEach((pattern, index) => {
    if (pattern.test(content)) reasons.push(`high_risk_pattern:${index}`);
  });

  const status = reasons.length ? MODERATION_STATUS.BLOCKED : MODERATION_STATUS.APPROVED;
  return { status, reasons };
};

const assertContentAllowed = (content, targetLabel = "content") => {
  const result = inspectContent(content);
  if (result.status === MODERATION_STATUS.BLOCKED) {
    throw ApiError.badRequest(`This ${targetLabel} violates feed community guidelines.`);
  }
  return result;
};

// NEW (AI Phase 5) — optional AI double-check for post content.
// Call this INSTEAD of assertContentAllowed() in feedPost.service.js
// for the createPost/editPost flows where an AI confidence upgrade is
// desired. Rule-based check is always layer-1; AI is layer-2 (soft).
const inspectContentWithAI = async (content, userId) => {
  // Layer 1: rule-based (always runs, O(1), synchronous)
  const ruleResult = inspectContent(content);
  if (ruleResult.status === MODERATION_STATUS.BLOCKED) {
    throw ApiError.badRequest("This post violates feed community guidelines.");
  }

  // Layer 2: AI double-check (best-effort, fire-and-check pattern)
  // Only runs when rule-based APPROVED — no point in double-checking a
  // post that already hard-blocked.
  try {
    const { getSuggestion } = getOrchestrator();
    const aiResult = await getSuggestion("spam_check", userId, {}, { content });
    const moderation = aiResult.data || aiResult;

    if (moderation.isSpam === true && moderation.confidence >= 85) {
      // AI is very confident this is spam — block it.
      throw ApiError.badRequest(
        `This post was flagged as spam by AI (confidence: ${moderation.confidence}%). ${moderation.reason || ""}`
      );
    }
    // AI said OK (or low-confidence — let it pass, human mods / reports handle edge cases)
    return { status: MODERATION_STATUS.APPROVED, reasons: [], aiChecked: true, aiResult };
  } catch (err) {
    // If the throw above was an ApiError (spam detected), re-throw it.
    if (err.statusCode || err.isOperational) throw err;

    // Any other error (network, timeout, parse) = AI service down.
    // Log and proceed with APPROVED — never block silently due to AI downtime.
    logger.warn("AI spam-check failed, proceeding with rule-based APPROVED", {
      module: "Feed",
      userId,
      error: err.message
    });
    return { status: MODERATION_STATUS.APPROVED, reasons: [], aiChecked: false };
  }
};

module.exports = {
  inspectContent,
  assertContentAllowed,
  inspectContentWithAI // NEW
};
