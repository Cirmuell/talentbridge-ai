// parser.js — PDF and text file parsing for TalentBridge AI
// Uses PDF.js loaded from CDN for PDF extraction

/**
 * Extract plain text from a File object (PDF or TXT).
 * Returns { name, text } where name is the sanitised filename.
 */
export async function extractTextFromFile(file) {
  const name = sanitiseName(file.name);

  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    const text = await extractPdfText(file);
    return { name, text };
  }

  // Plain text / docx-as-txt fallback
  const text = await readAsText(file);
  return { name, text };
}

/**
 * Use PDF.js (loaded globally via CDN) to extract text from a PDF File.
 */
async function extractPdfText(file) {
  if (!window.pdfjsLib) {
    throw new Error('PDF.js not loaded');
  }

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map(item => item.str).join(' ');
    pages.push(pageText);
  }

  return pages.join('\n\n');
}

/**
 * Read a file as UTF-8 text.
 */
function readAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsText(file, 'UTF-8');
  });
}

/**
 * Sanitise a filename for display (remove extension, clean up).
 */
function sanitiseName(filename) {
  return filename
    .replace(/\.[^/.]+$/, '') // remove extension
    .replace(/[_-]+/g, ' ')   // dashes/underscores to spaces
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parse multiple files and return array of { name, text } objects.
 */
export async function parseAllFiles(files) {
  const results = [];
  for (const file of files) {
    try {
      const result = await extractTextFromFile(file);
      results.push(result);
    } catch (err) {
      console.error(`Failed to parse ${file.name}:`, err);
      results.push({ name: sanitiseName(file.name), text: `[Could not extract text from ${file.name}]` });
    }
  }
  return results;
}
