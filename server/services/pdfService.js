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

module.exports = { extractPdfText };