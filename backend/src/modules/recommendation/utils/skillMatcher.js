// backend/src/modules/recommendation/utils/skillMatcher.js
const { normalizeSkillList, toSkillSet, getSkillClusterMates } = require("./normalization");

// A cluster-mate match (e.g. required "tensorflow", candidate has
// "pytorch") counts for half a match — real transferable skill, but not
// as strong a signal as the exact required skill itself.
const PARTIAL_CREDIT_WEIGHT = 0.5;

const computeSkillOverlap = (candidateSkills = [], targetSkills = []) => {
  const normalizedTarget = normalizeSkillList(targetSkills);

  if (normalizedTarget.length === 0) {
    return {
      matchedSkills: [],
      partiallyMatchedSkills: [],
      missingSkills: [],
      matchCount: 0,
      targetCount: 0,
      matchPercentage: 100
    };
  }

  const candidateSet = toSkillSet(candidateSkills);

  const matchedSkills = [];
  const partiallyMatchedSkills = [];
  const missingSkills = [];
  let weightedMatchCount = 0;

  normalizedTarget.forEach((skill) => {
    if (candidateSet.has(skill)) {
      matchedSkills.push(skill);
      weightedMatchCount += 1;
      return;
    }

    // Exact skill missing — check if the candidate has a cluster-mate
    // (same functional category, e.g. "deep learning frameworks").
    const clusterMates = getSkillClusterMates(skill);
    const hasClusterMate = clusterMates.some((mate) => candidateSet.has(mate));

    if (hasClusterMate) {
      partiallyMatchedSkills.push(skill);
      weightedMatchCount += PARTIAL_CREDIT_WEIGHT;
    } else {
      missingSkills.push(skill);
    }
  });

  const matchPercentage = Math.round((weightedMatchCount / normalizedTarget.length) * 100);

  return {
    matchedSkills,
    partiallyMatchedSkills,
    missingSkills,
    matchCount: matchedSkills.length,
    targetCount: normalizedTarget.length,
    matchPercentage
  };
};

const matchAgainstCandidateSkills = (candidateSkills, requiredSkills, preferredSkills) => {
  return {
    required: computeSkillOverlap(candidateSkills, requiredSkills),
    preferred: computeSkillOverlap(candidateSkills, preferredSkills)
  };
};

const matchCombinedSkills = (sourceSkills, requiredSkills = [], preferredSkills = []) => {
  const combinedTarget = [...requiredSkills, ...preferredSkills];
  return computeSkillOverlap(sourceSkills, combinedTarget);
};

module.exports = {
  computeSkillOverlap,
  matchAgainstCandidateSkills,
  matchCombinedSkills
};