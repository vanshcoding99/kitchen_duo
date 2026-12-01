const LINE_BREAK = /\r?\n/;
const SENTENCE_END = /(?<=[.!?])\s+/;
// "1. ", "2) ", "- " and "* " at the start of a line.
const LIST_MARKER = /^\s*(?:\d+[.)]|[-*•])\s+/;

function cleanLines(text) {
  return text
    .split(LINE_BREAK)
    .map((line) => line.replace(LIST_MARKER, '').trim())
    .filter((line) => line !== '');
}

// Recipes are stored as plain text. One line per step is the usual way people write them;
// a single paragraph is split into sentences instead.
function splitSteps(instructions) {
  if (typeof instructions !== 'string') {
    return [];
  }
  let pieces = cleanLines(instructions);
  if (pieces.length === 1) {
    pieces = pieces[0].split(SENTENCE_END);
  }
  return pieces.map((text, index) => ({ number: index + 1, text }));
}

module.exports = { splitSteps };
