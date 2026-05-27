/**
 * FocusFlow - Bionic Reading formatter
 *
 * Turns plain English text into a "bionic reading" style by wrapping the first
 * 40% of each word's letters with ** for emphasis (Markdown bold).
 *
 * Design goals:
 * - Preserve original whitespace and punctuation exactly.
 * - Only transform word tokens (ASCII letters with optional internal apostrophes).
 * - Be deterministic: boldLen = ceil(word.length * 0.4), minimum 1.
 */

/**
 * @param {string} text
 * @returns {string}
 */
function bionicFix(text) {
  if (text == null) return "";
  const input = String(text);
  if (input.length === 0) return "";

  // Word definition:
  // - One or more ASCII letters
  // - Allows internal apostrophes like "don't", "I'll", "students'"
  //   (but still treats punctuation around it as separate tokens)
  const wordRegex = /[A-Za-z]+(?:'[A-Za-z]+)*/g;

  let out = "";
  let lastIdx = 0;
  let match;

  while ((match = wordRegex.exec(input)) !== null) {
    const word = match[0];
    const start = match.index;
    const end = start + word.length;

    // Append untouched content between matches (spaces, punctuation, etc.)
    if (start > lastIdx) out += input.slice(lastIdx, start);

    const boldLen = Math.max(1, Math.ceil(word.length * 0.4));
    out += `**${word.slice(0, boldLen)}**${word.slice(boldLen)}`;

    lastIdx = end;
  }

  // Append any remaining tail content after the last match.
  if (lastIdx < input.length) out += input.slice(lastIdx);

  return out;
}

module.exports = { bionicFix };

// -----------------------
// Mock data tests (Node)
// -----------------------
if (require.main === module) {
  const assert = require("node:assert/strict");

  /** @type {{name: string, input: string, expected: string}[]} */
  const cases = [
    {
      name: "basic sentence",
      input: "Hello world.",
      expected: "**He**llo **wo**rld.",
    },
    {
      name: "keeps spacing and punctuation",
      input: "Wait...  really?!  Yes.",
      expected: "**Wa**it...  **rea**lly?!  **Ye**s.",
    },
    {
      name: "handles apostrophes inside words",
      input: "Don't stop believing; I'll be there.",
      expected: "**Do**n't **st**op **beli**eving; **I'**ll **b**e **th**ere.",
    },
    {
      name: "numbers and symbols are untouched",
      input: "Read 2 chapters in 15-min blocks @ 3pm.",
      expected: "**Re**ad 2 **chap**ters **i**n 15-**mi**n **blo**cks @ 3**p**m.",
    },
    {
      name: "empty and nullish",
      input: "",
      expected: "",
    },
  ];

  for (const c of cases) {
    const actual = bionicFix(c.input);
    assert.equal(actual, c.expected, c.name);
  }

  // A small demo printout
  const demo =
    "FocusFlow helps ADHD readers stay engaged by highlighting key word starts.";
  console.log("Input : ", demo);
  console.log("Output: ", bionicFix(demo));
  console.log(`\nOK (${cases.length} mock cases)`);
}

