// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";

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
export function buildScriptureUrl(reference: ScriptureReference, verseCount: number): string {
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

type ByuCitationInput = {
  /** Actual speech URL discovered and verified by the caller, not a generated slug. */
  speechUrl: string;
  /** Existing HTML id verified on that speech; never a counted paragraph number. */
  sectionId?: string;
  passage?: {
    /** Exact text of ONE supporting HTML paragraph, excluding footnote markers. */
    paragraphText: string;
    /** Visible page text, including repeated pull quotes, to check for ambiguity. */
    pageText: string;
  };
};

export type ByuCitation = {
  url: string;
  kind: "text-fragment" | "section" | "speech";
  speechUrl: string;
  sectionUrl?: string;
};

function normalizeText(text: string): string {
  if (typeof text !== "string") throw new TypeError("Passage text must be a string");
  return text.normalize("NFC").replace(/\s+/gu, " ").trim();
}

function encodeFragmentText(text: string): string {
  // Text-fragment syntax reserves '-' as well as commas and '&'.
  return encodeURIComponent(text).replace(/[-!'()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** Build links only: no network calls, transcript persistence or browser detection.
 * A missing/ambiguous passage falls back to a known section, then the whole speech.
 * Alternatives remain explicit because browsers do not report highlight success.
 */
export function buildByuCitation(input: ByuCitationInput): ByuCitation {
  if (!input || typeof input.speechUrl !== "string") {
    throw new TypeError("A verified BYU speech URL is required");
  }
  const source = new URL(input.speechUrl);
  if (source.protocol !== "https:" || source.hostname !== "speeches.byu.edu" ||
      source.port || source.username || source.password ||
      !/^\/talks\/[a-z0-9-]+\/[a-z0-9-]+\/?$/.test(source.pathname)) {
    throw new RangeError("Expected an HTTPS BYU Speeches talk URL with two canonical slugs");
  }
  // Discard tracking parameters and any stale navigation target.
  source.search = "";
  source.hash = "";
  source.pathname = `${source.pathname.replace(/\/$/, "")}/`;
  const speechUrl = source.href;
  if (input.sectionId !== undefined &&
      (typeof input.sectionId !== "string" || !/^[a-zA-Z][a-zA-Z0-9_.:-]*$/.test(input.sectionId))) {
    throw new RangeError("sectionId must be an existing HTML id without a leading #");
  }
  const sectionUrl = input.sectionId ? `${speechUrl}#${input.sectionId}` : undefined;
  const fallback: ByuCitation = {
    url: sectionUrl ?? speechUrl,
    kind: sectionUrl ? "section" : "speech",
    speechUrl,
    ...(sectionUrl ? { sectionUrl } : {}),
  };
  if (!input.passage) return fallback;

  const paragraph = normalizeText(input.passage.paragraphText);
  const page = normalizeText(input.passage.pageText).toLowerCase();
  const needle = paragraph.toLowerCase();
  if (!needle) return fallback;
  const first = page.indexOf(needle);
  if (first < 0 || page.indexOf(needle, first + 1) !== -1) return fallback;

  return {
    ...fallback,
    // Keep the verified section id as an ordinary fragment alongside the directive.
    url: `${speechUrl}#${input.sectionId ?? ""}:~:text=${encodeFragmentText(paragraph)}`,
    kind: "text-fragment",
  };
}
