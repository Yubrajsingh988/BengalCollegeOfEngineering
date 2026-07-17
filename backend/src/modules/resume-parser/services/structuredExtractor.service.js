const { extractSkills } = require("./skillExtractor.service");

const MAX_ITEMS = 12;
const MONTH_PATTERN = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const YEAR_PATTERN = "(19|20)\\d{2}";
const DATE_RANGE_REGEX = new RegExp(`(${MONTH_PATTERN}\\s+)?${YEAR_PATTERN}\\s*(-|to|–|—)\\s*((${MONTH_PATTERN}\\s+)?${YEAR_PATTERN}|present|current|now)`, "i");
const YEAR_REGEX = /\b(19|20)\d{2}\b/g;

const compact = (value = "") => String(value).replace(/\s+/g, " ").trim();
const cleanBullet = (value = "") => compact(value).replace(/^[-*•]\s*/, "");
const uniq = (values = []) => [...new Set(values.filter(Boolean))];
const limitText = (value = "", max = 500) => compact(value).slice(0, max);

const normalizeUrl = (url) => {
  const trimmed = compact(url).replace(/[),.;]+$/g, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(github\.com|linkedin\.com|www\.)/i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
};

const extractLinks = (cleanText = "") => {
  const urls = uniq((cleanText.match(/https?:\/\/[^\s)>,]+|(?:github|linkedin)\.com\/[^\s)>,]+|www\.[^\s)>,]+/gi) || []).map(normalizeUrl));
  const emails = uniq(cleanText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []);
  const phones = uniq(cleanText.match(/(?:\+?\d[\d\s().-]{8,}\d)/g) || [])
    .map(compact)
    .filter((value) => value.replace(/\D/g, "").length >= 10 && !/^\d{4}\s*-\s*\d{4}$/.test(value));

  return {
    emails: emails.slice(0, 5),
    phones: phones.slice(0, 5),
    urls: urls.slice(0, 20),
    github: urls.find((url) => /github\.com/i.test(url)) || "",
    linkedin: urls.find((url) => /linkedin\.com/i.test(url)) || "",
    portfolio: urls.find((url) => !/github\.com|linkedin\.com/i.test(url)) || ""
  };
};

const splitBlocks = (lines = []) => {
  const blocks = [];
  let current = [];

  for (const rawLine of lines.filter(Boolean)) {
    const startsWithBullet = /^[-*•]\s*/.test(rawLine);
    const line = cleanBullet(rawLine);
    if (!line) continue;
    const startsNew = current.length > 0 && (
      DATE_RANGE_REGEX.test(line) ||
      (!startsWithBullet && /^[A-Z][A-Za-z0-9 .&()+/#-]{2,80}$/.test(line) && current.length >= 2)
    );
    if (startsNew) {
      blocks.push(current);
      current = [];
    }
    current.push(line);
  }

  if (current.length) blocks.push(current);
  return blocks.slice(0, MAX_ITEMS);
};

const skillsFromLines = (lines = []) => {
  const result = extractSkills({
    cleanText: lines.join("\n"),
    sections: { unclassified: lines }
  });
  return result.highConfidenceSkills?.length ? result.highConfidenceSkills : result.skills || [];
};

const parseDateRange = (text = "") => {
  const match = text.match(DATE_RANGE_REGEX);
  if (!match) return { startDateText: "", endDateText: "", currentlyActive: false };
  const raw = match[0];
  const parts = raw.split(/\s*(?:-|to|–|—)\s*/i);
  const end = compact(parts[1] || "");
  return {
    startDateText: compact(parts[0] || ""),
    endDateText: end,
    currentlyActive: /present|current|now/i.test(end)
  };
};

const inferEducationLevel = (text = "") => {
  const lower = text.toLowerCase();
  if (/\b(phd|doctor|doctorate)\b/.test(lower)) return "phd";
  if (/\b(m\.?tech|mtech|m\.?e\.?|master|mba|msc|mca)\b/.test(lower)) return "master";
  if (/\b(diploma|polytechnic)\b/.test(lower)) return "diploma";
  if (/\b(b\.?tech|btech|b\.?e\.?|bachelor|bsc|bca)\b/.test(lower)) return "bachelor";
  return "other";
};

const extractCgpa = (text = "") => {
  const cgpa = text.match(/\b(?:cgpa|gpa)\s*[:\-]?\s*([0-9](?:\.[0-9]{1,2})?|10(?:\.0{1,2})?)\b/i);
  if (cgpa) return Number(cgpa[1]);
  const percent = text.match(/\b([0-9]{2}(?:\.[0-9]{1,2})?)\s*%/);
  return percent ? Number(percent[1]) : null;
};

const extractEducation = (sections = {}) => {
  const lines = sections.education || [];
  return splitBlocks(lines).map((block) => {
    const text = block.join(" ");
    const years = [...text.matchAll(YEAR_REGEX)].map((match) => Number(match[0]));
    const degreeLine = block.find((line) => /\b(b\.?tech|m\.?tech|bachelor|master|diploma|phd|mba|bca|mca|bsc|msc|degree)\b/i.test(line)) || block[0] || "";
    const institutionLine = block.find((line) => /\b(university|college|institute|school|academy|vidyalaya|campus)\b/i.test(line)) || block[1] || "";
    const branchMatch = text.match(/\b(?:in|branch\s*:?)\s+([A-Za-z .&-]{3,80})(?:,|\.|\(|\||$)/i);

    return {
      institution: limitText(institutionLine, 180),
      degree: limitText(degreeLine, 140),
      branch: limitText(branchMatch?.[1] || "", 140),
      educationLevel: inferEducationLevel(text),
      startYear: years.length ? Math.min(...years) : null,
      endYear: years.length > 1 ? Math.max(...years) : null,
      current: /present|current|pursuing/i.test(text),
      grade: extractCgpa(text),
      rawText: limitText(text, 800)
    };
  }).filter((item) => item.institution || item.degree || item.rawText);
};

const extractExperience = (sections = {}) => {
  const lines = sections.experience || [];
  return splitBlocks(lines).map((block) => {
    const text = block.join(" ");
    const header = block[0] || "";
    const second = block[1] || "";
    const atMatch = header.match(/^(.+?)\s+(?:at|@)\s+(.+?)(?:\s*\||,|$)/i);
    const { startDateText, endDateText, currentlyActive } = parseDateRange(text);

    return {
      company: limitText(atMatch?.[2] || second.replace(DATE_RANGE_REGEX, ""), 180),
      position: limitText(atMatch?.[1] || header.replace(DATE_RANGE_REGEX, ""), 140),
      startDateText,
      endDateText,
      currentlyWorking: currentlyActive,
      description: limitText(block.slice(1).join(" "), 1200),
      highlights: block.slice(1, 6).map((line) => limitText(line, 250)),
      skills: skillsFromLines(block).slice(0, 20),
      rawText: limitText(text, 1200)
    };
  }).filter((item) => item.company || item.position || item.rawText);
};

const extractProjects = (sections = {}) => {
  const lines = sections.projects || [];
  return splitBlocks(lines).map((block) => {
    const text = block.join(" ");
    const urls = extractLinks(text).urls;
    const githubUrl = urls.find((url) => /github\.com/i.test(url)) || "";
    const demoUrl = urls.find((url) => !/github\.com/i.test(url)) || "";

    return {
      title: limitText((block[0] || "").replace(DATE_RANGE_REGEX, ""), 180),
      description: limitText(block.slice(1).join(" "), 1200),
      techStack: skillsFromLines(block).slice(0, 25),
      githubUrl,
      demoUrl,
      rawText: limitText(text, 1200)
    };
  }).filter((item) => item.title || item.description || item.rawText);
};

const extractStructuredProfile = (cleanTextResult = {}) => {
  const { cleanText = "", sections = {} } = cleanTextResult;
  return {
    links: extractLinks(cleanText),
    education: extractEducation(sections),
    experience: extractExperience(sections),
    projects: extractProjects(sections)
  };
};

module.exports = {
  extractStructuredProfile,
  extractLinks,
  extractEducation,
  extractExperience,
  extractProjects
};
