const path = require("path");
const { PDFParse } = require("pdf-parse");

/**
 * Extract plain text from a PDF file using the pdf-parse v2 PDFParse API.
 *
 * @param {Buffer} buffer - Raw PDF file bytes
 * @returns {Promise<{ text: string, numPages: number }>}
 */
const extractPdfText = async (buffer) => {
  const parser = new PDFParse({
    data: new Uint8Array(buffer),
    verbosity: 0,
  });

  try {
    const result = await parser.getText();
    return {
      text: result.text,
      numPages: result.total,
    };
  } finally {
    await parser.destroy();
  }
};

/**
 * Extract text from an uploaded resume or job description.
 * Supports PDF, TXT and Markdown files (in-memory multer uploads).
 *
 * @param {{ buffer: Buffer, originalname: string, mimetype: string }} file
 * @returns {Promise<string>}
 */
const extractUploadText = async (file) => {
  if (!file || !file.buffer) {
    return "";
  }

  const extension = path.extname(file.originalname || "").toLowerCase();

  if (extension === ".pdf" || file.mimetype === "application/pdf") {
    const { text } = await extractPdfText(file.buffer);
    return text;
  }

  if (
    [".txt", ".md"].includes(extension) ||
    (file.mimetype || "").startsWith("text/")
  ) {
    return file.buffer.toString("utf8");
  }

  throw new Error("Unsupported file type. Upload a PDF, TXT or MD file.");
};

module.exports = { extractPdfText, extractUploadText };
