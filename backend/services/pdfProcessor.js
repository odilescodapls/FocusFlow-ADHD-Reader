import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
// pdf-parse@1.x exports a single function directly via module.exports.
const pdf = require("pdf-parse");
// `bionicFixer.js` is authored as CommonJS; `createRequire` lets us reuse it from ESM backend code.
// Path is relative to `fullstack-app/backend/services/`.
const { bionicFix } = require("../../bionicFixer.js");

function escapeHtml(unsafe) {
  return String(unsafe)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Convert the `**bold**` markdown produced by `bionicFix` into safe HTML.
 * Any other characters are HTML-escaped to avoid injection.
 *
 * @param {string} markdown
 * @returns {string}
 */
function bionicMarkdownToSafeHtml(markdown) {
  const s = String(markdown ?? "");
  if (s.length === 0) return "";

  let out = "";
  let i = 0;

  while (i < s.length) {
    const open = s.indexOf("**", i);
    if (open === -1) {
      out += escapeHtml(s.slice(i)).replaceAll("\n", "<br/>");
      break;
    }

    // Normal text before the bold marker
    out += escapeHtml(s.slice(i, open)).replaceAll("\n", "<br/>");

    const close = s.indexOf("**", open + 2);
    if (close === -1) {
      // Unbalanced marker: treat the rest as normal text.
      out += escapeHtml(s.slice(open)).replaceAll("\n", "<br/>");
      break;
    }

    const inner = s.slice(open + 2, close);
    out += `<strong>${escapeHtml(inner).replaceAll("\n", "<br/>")}</strong>`;
    i = close + 2;
  }

  return out;
}

/**
 * Split extracted PDF text into short "meaning chunks" (paragraph-like units).
 * Heuristic:
 * - Start with blank-line separation.
 * - Then further pack sentences/lines into chunks limited by maxChars.
 *
 * @param {string} raw
 * @param {{ maxChars?: number }} [opts]
 * @returns {string[]}
 */
function splitIntoMeaningChunks(raw, opts = {}) {
  const maxChars = Number.isFinite(opts.maxChars) ? opts.maxChars : 420;

  // Normalize line endings and trim excessive surrounding whitespace.
  const normalized = String(raw ?? "").replaceAll("\r\n", "\n").replaceAll("\r", "\n").trim();
  if (!normalized) return [];

  const blocks = normalized
    .split(/\n{2,}/g) // blank lines
    .map((b) => b.trim())
    .filter(Boolean);

  /** @type {string[]} */
  const chunks = [];

  for (const block of blocks) {
    // Prefer sentence packing; if a block has no obvious sentence boundaries, fall back to lines.
    const sentenceLike = block.split(/(?<=[.!?])\s+(?=[A-Z])/g).filter(Boolean);
    const units = sentenceLike.length > 1 ? sentenceLike : block.split("\n").filter(Boolean);

    let acc = "";
    for (const u of units) {
      const candidate = acc ? `${acc} ${u}` : u;
      if (candidate.length <= maxChars) {
        acc = candidate;
        continue;
      }

      if (acc) chunks.push(acc);
      // If a single unit is already too long, hard-wrap by words.
      if (u.length > maxChars) {
        let wordAcc = "";
        for (const word of u.split(/\s+/g)) {
          const wCandidate = wordAcc ? `${wordAcc} ${word}` : word;
          if (wCandidate.length <= maxChars) {
            wordAcc = wCandidate;
          } else {
            if (wordAcc) chunks.push(wordAcc);
            wordAcc = word;
          }
        }
        if (wordAcc) chunks.push(wordAcc);
        acc = "";
      } else {
        acc = u;
      }
    }
    if (acc) chunks.push(acc);
  }

  return chunks;
}

/**
 * Parse a PDF buffer into final HTML string with bionic emphasis applied.
 *
 * @param {Buffer} fileBuffer
 * @returns {Promise<string>} HTML string
 */
export async function processIncomingPDF(fileBuffer) {
  if (!fileBuffer || !(fileBuffer instanceof Buffer) || fileBuffer.length === 0) {
    throw new Error("processIncomingPDF: fileBuffer must be a non-empty Buffer.");
  }

  const parsed = await pdf(fileBuffer);
  const text = String(parsed?.text ?? "").trim();
  if (!text) return "";

  const chunks = splitIntoMeaningChunks(text, { maxChars: 420 });
  const htmlParagraphs = chunks.map((chunk) => {
    const bionicMarkdown = bionicFix(chunk);
    const safeHtml = bionicMarkdownToSafeHtml(bionicMarkdown);
    return `<p>${safeHtml}</p>`;
  });

  return htmlParagraphs.join("\n");
}

