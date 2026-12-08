// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import type { CitationStrategy } from "./citation-strategy.ts";

// Canonical book codes from the Church's Book of Mormon table of contents.
// These are citation mappings, not permission to fetch the linked content.
const bookChapters = {
  "1-ne": 22, "2-ne": 33, jacob: 7, enos: 1, jarom: 1, omni: 1,
  "w-of-m": 1, mosiah: 29, alma: 63, hel: 16, "3-ne": 30,
  "4-ne": 1, morm: 9, ether: 15, moro: 10,
} as const;

export type ScriptureReference = {
  collection: "bofm";
  book: keyof typeof bookChapters;
  chapter: number;
  startVerse: number;
  endVerse?: number;
};

function positiveInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${name} must be a positive safe integer`);
  }
}

/** Build an English citation URL without fetching Church content.
 * verseCount must come from the caller's validated chapter metadata, not an LLM.
 */
function buildScriptureUrl(reference: ScriptureReference, verseCount: number): string {
  if (!reference || reference.collection !== "bofm" ||
      !Object.hasOwn(bookChapters, reference.book)) {
    throw new RangeError("Only canonical Book of Mormon book codes are supported");
  }
  positiveInteger(reference.chapter, "chapter");
  positiveInteger(verseCount, "verseCount");
  positiveInteger(reference.startVerse, "startVerse");
  const end = reference.endVerse === undefined ? reference.startVerse : reference.endVerse;
  positiveInteger(end, "endVerse");
  if (reference.chapter > bookChapters[reference.book]) {
    throw new RangeError("Chapter is outside this book");
  }
  if (end < reference.startVerse || end > verseCount) {
    throw new RangeError("Verse range is outside the supplied chapter bounds");
  }
  const range = reference.startVerse === end
    ? `p${end}` : `p${reference.startVerse}-p${end}`;
  return `https://www.churchofjesuschrist.org/study/scriptures/bofm/${reference.book}/${reference.chapter}?lang=eng&id=${range}#p${reference.startVerse}`;
}

export type ScriptureCitationInput = { reference: ScriptureReference; verseCount: number };

export const scriptureCitationStrategy: CitationStrategy<ScriptureCitationInput, string> = {
  build: ({ reference, verseCount }) => buildScriptureUrl(reference, verseCount),
};
