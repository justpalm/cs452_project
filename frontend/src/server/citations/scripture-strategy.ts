// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import type { CitationStrategy } from "./citation-strategy.ts";

// Canonical English Standard Works book codes and chapter/section bounds.
// These are citation mappings, not permission to fetch the linked content.
export const scriptureBooks = {
  ot: {
    gen: 50,
    ex: 40,
    lev: 27,
    num: 36,
    deut: 34,
    josh: 24,
    judg: 21,
    ruth: 4,
    "1-sam": 31,
    "2-sam": 24,
    "1-kgs": 22,
    "2-kgs": 25,
    "1-chr": 29,
    "2-chr": 36,
    ezra: 10,
    neh: 13,
    esth: 10,
    job: 42,
    ps: 150,
    prov: 31,
    eccl: 12,
    song: 8,
    isa: 66,
    jer: 52,
    lam: 5,
    ezek: 48,
    dan: 12,
    hosea: 14,
    joel: 3,
    amos: 9,
    obad: 1,
    jonah: 4,
    micah: 7,
    nahum: 3,
    hab: 3,
    zeph: 3,
    hag: 2,
    zech: 14,
    mal: 4,
  },
  nt: {
    matt: 28,
    mark: 16,
    luke: 24,
    john: 21,
    acts: 28,
    rom: 16,
    "1-cor": 16,
    "2-cor": 13,
    gal: 6,
    eph: 6,
    philip: 4,
    col: 4,
    "1-thes": 5,
    "2-thes": 3,
    "1-tim": 6,
    "2-tim": 4,
    titus: 3,
    philem: 1,
    heb: 13,
    james: 5,
    "1-pet": 5,
    "2-pet": 3,
    "1-jn": 5,
    "2-jn": 1,
    "3-jn": 1,
    jude: 1,
    rev: 22,
  },
  "dc-testament": { dc: 138, od: 2 },
  pgp: { moses: 8, abr: 5, "js-m": 1, "js-h": 1, "a-of-f": 1 },
  bofm: {
    "1-ne": 22,
    "2-ne": 33,
    jacob: 7,
    enos: 1,
    jarom: 1,
    omni: 1,
    "w-of-m": 1,
    mosiah: 29,
    alma: 63,
    hel: 16,
    "3-ne": 30,
    "4-ne": 1,
    morm: 9,
    ether: 15,
    moro: 10,
  },
} as const;

export type ScriptureReference = {
  collection: keyof typeof scriptureBooks;
  book: string;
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
function buildScriptureUrl(
  reference: ScriptureReference,
  verseCount: number,
): string {
  const books: Record<string, number> | undefined =
    reference && Object.hasOwn(scriptureBooks, reference.collection)
      ? scriptureBooks[reference.collection]
      : undefined;
  if (!books || !Object.hasOwn(books, reference.book)) {
    throw new RangeError(
      "Only canonical Standard Works book codes are supported",
    );
  }
  positiveInteger(reference.chapter, "chapter");
  positiveInteger(verseCount, "verseCount");
  positiveInteger(reference.startVerse, "startVerse");
  const end =
    reference.endVerse === undefined
      ? reference.startVerse
      : reference.endVerse;
  positiveInteger(end, "endVerse");
  if (reference.chapter > books[reference.book]) {
    throw new RangeError("Chapter is outside this book");
  }
  if (end < reference.startVerse || end > verseCount) {
    throw new RangeError("Verse range is outside the supplied chapter bounds");
  }
  const range =
    reference.startVerse === end
      ? `p${end}`
      : `p${reference.startVerse}-p${end}`;
  return `https://www.churchofjesuschrist.org/study/scriptures/${reference.collection}/${reference.book}/${reference.chapter}?lang=eng&id=${range}#p${reference.startVerse}`;
}

export type ScriptureCitationInput = {
  reference: ScriptureReference;
  verseCount: number;
};

export const scriptureCitationStrategy: CitationStrategy<
  ScriptureCitationInput,
  string
> = {
  build: ({ reference, verseCount }) =>
    buildScriptureUrl(reference, verseCount),
};
