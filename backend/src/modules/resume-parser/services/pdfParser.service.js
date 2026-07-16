// backend/src/modules/resume-parser/services/pdfParser.service.js
//
// Using pdf-parse v1.x (^1.1.1).
//
// pdf-parse v2 has a critical production bug: it globally overrides
// JSON.parse() inside its CJS bundle, which corrupts Express's
// body-parser and causes every JSON POST request to fail with:
//   "SyntaxError: Expected property name or '}' in JSON at position 1"
//
// v1.1.1 uses the simple callable-function API:
//   pdfParse(buffer) => Promise<{ text, numpages, info, ... }>
// and does NOT patch any globals.
const fs = require("fs/promises");
const pdfParse = require("pdf-parse");
const ApiError = require("../../../shared/errors/ApiError");
const logger = require("../../../shared/logger/logger");

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSION = ".pdf";
const ALLOWED_MIME_TYPE = "application/pdf";

const validateFile = async (filePath, originalName, mimeType, sizeInBytes) => {
  try {
    await fs.access(filePath);
  } catch {
    throw ApiError.notFound("Uploaded resume file not found on server");
  }
  const extension = (originalName || "").toLowerCase().slice(-4);
  if (extension !== ALLOWED_EXTENSION) {
    throw ApiError.validation("Only PDF files are supported for resume upload");
  }
  if (mimeType && mimeType !== ALLOWED_MIME_TYPE) {
    throw ApiError.validation("Invalid file type. Expected application/pdf");
  }
  if (sizeInBytes && sizeInBytes > MAX_FILE_SIZE_BYTES) {
    throw ApiError.validation("Resume file must be smaller than 5MB");
  }
};

const parsePdf = async (filePath, fileMeta = {}) => {
  const { originalName = "", mimeType = "", sizeInBytes = 0, userId = null } = fileMeta;

  await validateFile(filePath, originalName, mimeType, sizeInBytes);

  let buffer;
  try {
    buffer = await fs.readFile(filePath);
  } catch (err) {
    logger.error("Failed to read resume file from disk", { module: "ResumeParser", userId, error: err.message });
    throw ApiError.internal("Could not read the uploaded resume file");
  }

  let data;
  try {
    // pdf-parse v1 API: pdfParse(buffer) returns a promise that resolves to
    // { text, numpages, info, metadata, version }
    data = await pdfParse(buffer);
  } catch (err) {
    logger.error("pdf-parse failed to parse PDF", { module: "ResumeParser", userId, error: err.message });
    if (/password|encrypted/i.test(err.message)) {
      throw ApiError.validation("This PDF is password protected. Please upload an unprotected file.");
    }
    throw ApiError.validation("Invalid or corrupted PDF file. Please try a different file.");
  }

  const rawText = data?.text || "";
  const result = {
    rawText,
    pageCount: data?.numpages || 0,
    info: {
      title: data?.info?.Title || null,
      author: data?.info?.Author || null,
      creator: data?.info?.Creator || null,
      producer: data?.info?.Producer || null
    },
    characterCount: rawText.length
  };

  if (!result.rawText || result.rawText.trim().length === 0) {
    throw ApiError.validation("No extractable text found in this PDF. It may be a scanned image without OCR.");
  }

  logger.info("Resume PDF parsed successfully", {
    module: "ResumeParser",
    userId,
    pages: result.pageCount,
    characters: result.characterCount
  });

  return result;
};

module.exports = {
  parsePdf,
  validateFile,
  MAX_FILE_SIZE_BYTES,
  ALLOWED_EXTENSION,
  ALLOWED_MIME_TYPE
};