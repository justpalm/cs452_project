// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import "server-only";
import type { ChatCitation } from "../../features/chat/read-chat-response.ts";
import { citationService } from "../citations/service.ts";
import { createServiceDatabaseClient } from "../db/service-client.ts";
import { deduplicateChunkIds } from "./validation.ts";

const SCRIPTURE_COLLECTION_PATTERN =
  /^https:\/\/www\.churchofjesuschrist\.org\/study\/scriptures\/(bofm|dc-testament|pgp|ot|nt)(?:\/|\?|$)/;
const SAFE_ANCHOR_PATTERN = /^[a-zA-Z0-9_.:-]+$/;

const SCRIPTURE_BOOK_TITLES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  bofm: {
    "1-ne": "1 Nephi",
    "2-ne": "2 Nephi",
    jacob: "Jacob",
    enos: "Enos",
    jarom: "Jarom",
    omni: "Omni",
    "w-of-m": "Words of Mormon",
    mosiah: "Mosiah",
    alma: "Alma",
    hel: "Helaman",
    "3-ne": "3 Nephi",
    "4-ne": "4 Nephi",
    morm: "Mormon",
    ether: "Ether",
    moro: "Moroni",
  },
  "dc-testament": {
    dc: "Doctrine and Covenants",
    od: "Official Declaration",
  },
  pgp: {
    moses: "Moses",
    abr: "Abraham",
    "abr-fac": "Facsimile",
    "js-m": "Joseph Smith—Matthew",
    "js-h": "Joseph Smith—History",
    "a-of-f": "Articles of Faith",
  },
  ot: {
    gen: "Genesis",
    ex: "Exodus",
    lev: "Leviticus",
    num: "Numbers",
    deut: "Deuteronomy",
    josh: "Joshua",
    judg: "Judges",
    ruth: "Ruth",
    "1-sam": "1 Samuel",
    "2-sam": "2 Samuel",
    "1-kgs": "1 Kings",
    "2-kgs": "2 Kings",
    "1-chr": "1 Chronicles",
    "2-chr": "2 Chronicles",
    ezra: "Ezra",
    neh: "Nehemiah",
    esth: "Esther",
    job: "Job",
    ps: "Psalms",
    prov: "Proverbs",
    eccl: "Ecclesiastes",
    song: "Song of Solomon",
    isa: "Isaiah",
    jer: "Jeremiah",
    lam: "Lamentations",
    ezek: "Ezekiel",
    dan: "Daniel",
    hosea: "Hosea",
    joel: "Joel",
    amos: "Amos",
    obad: "Obadiah",
    jonah: "Jonah",
    micah: "Micah",
    nahum: "Nahum",
    hab: "Habakkuk",
    zeph: "Zephaniah",
    hag: "Haggai",
    zech: "Zechariah",
    mal: "Malachi",
  },
  nt: {
    matt: "Matthew",
    mark: "Mark",
    luke: "Luke",
    john: "John",
    acts: "Acts",
    rom: "Romans",
    "1-cor": "1 Corinthians",
    "2-cor": "2 Corinthians",
    gal: "Galatians",
    eph: "Ephesians",
    philip: "Philippians",
    col: "Colossians",
    "1-thes": "1 Thessalonians",
    "2-thes": "2 Thessalonians",
    "1-tim": "1 Timothy",
    "2-tim": "2 Timothy",
    titus: "Titus",
    philem: "Philemon",
    heb: "Hebrews",
    james: "James",
    "1-pet": "1 Peter",
    "2-pet": "2 Peter",
    "1-jn": "1 John",
    "2-jn": "2 John",
    "3-jn": "3 John",
    jude: "Jude",
    rev: "Revelation",
  },
};

export type StoredChunkCitationRow = {
  id: string;
  book: string | null;
  chapter: number | null;
  start_unit: number;
  end_unit: number;
  start_anchor: string | null;
  chunking_version: number;
  publication: {
    title: string;
    publication_type: string;
    source_url: string;
    language: string;
  };
};

function unitRangeText(start: number, end: number): string {
  return end !== start ? `${start}-${end}` : `${start}`;
}

export function resolveChunkRowToCitation(row: StoredChunkCitationRow): ChatCitation {
  const { publication } = row;
  if (publication.publication_type === "byu_speech") {
    const byu = citationService.build("byu_speech", {
      speechUrl: publication.source_url,
      sectionId: row.start_anchor ?? undefined,
    });
    const plural = row.end_unit !== row.start_unit ? "s" : "";
    return {
      chunkId: row.id,
      title: publication.title,
      source: "byu_speech",
      locator: `${publication.title}, paragraph${plural} ${unitRangeText(row.start_unit, row.end_unit)}`,
      url: byu.url,
    };
  }

  if (publication.publication_type !== "scripture") {
    throw new RangeError(`Unsupported citation publication type: ${publication.publication_type}`);
  }

  const collectionMatch = SCRIPTURE_COLLECTION_PATTERN.exec(publication.source_url);
  if (!collectionMatch || !row.book || !Number.isSafeInteger(row.chapter) || (row.chapter as number) < 1) {
    throw new RangeError("Scripture chunk is missing canonical collection, book, or chapter metadata");
  }
  const collection = collectionMatch[1];
  const bookTitle = SCRIPTURE_BOOK_TITLES[collection]?.[row.book];
  if (!bookTitle) {
    throw new RangeError(`Unsupported scripture book: ${collection}/${row.book}`);
  }
  const chapter = row.chapter as number;
  const title = `${bookTitle} ${chapter}`;

  if (row.chunking_version === 3) {
    const plural = row.end_unit !== row.start_unit ? "s" : "";
    const locator = `${title}, paragraph${plural} ${unitRangeText(row.start_unit, row.end_unit)}`;
    const pathSegment = row.book === "abr-fac" ? `abr/fac-${chapter}` : `${row.book}/${chapter}`;
    const language = encodeURIComponent(publication.language || "eng");
    let anchorSuffix = "";
    if (row.start_anchor) {
      if (!SAFE_ANCHOR_PATTERN.test(row.start_anchor)) {
        throw new RangeError("Invalid scripture paragraph anchor");
      }
      anchorSuffix = `&id=${row.start_anchor}#${row.start_anchor}`;
    }
    return {
      chunkId: row.id,
      title,
      source: "scripture",
      locator,
      url: `https://www.churchofjesuschrist.org/study/scriptures/${collection}/${pathSegment}?lang=${language}${anchorSuffix}`,
    };
  }

  const url = citationService.build("scripture", {
    reference: {
      collection,
      book: row.book,
      chapter,
      startVerse: row.start_unit,
      endVerse: row.end_unit,
    },
    verseCount: row.end_unit,
  });

  return {
    chunkId: row.id,
    title,
    source: "scripture",
    locator: `${title}:${unitRangeText(row.start_unit, row.end_unit)}`,
    url,
  };
}

export async function resolveCitationsByChunkIds(chunkIds: readonly string[]): Promise<Map<string, ChatCitation>> {
  const uniqueIds = deduplicateChunkIds(chunkIds);
  const resolved = new Map<string, ChatCitation>();
  if (uniqueIds.length === 0) return resolved;

  const serviceClient = createServiceDatabaseClient();
  const { data, error } = await serviceClient
    .from("content_chunks")
    .select(
      "id, book, chapter, start_unit, end_unit, start_anchor, chunking_version, publications!inner(title, publication_type, source_url, language)",
    )
    .in("id", uniqueIds);

  if (error) {
    throw new Error("Failed to resolve citation metadata");
  }

  for (const row of data ?? []) {
    const rawPub = Array.isArray(row.publications) ? row.publications[0] : row.publications;
    if (!rawPub) continue;
    const citation = resolveChunkRowToCitation({
      id: row.id,
      book: row.book,
      chapter: row.chapter,
      start_unit: row.start_unit,
      end_unit: row.end_unit,
      start_anchor: row.start_anchor,
      chunking_version: row.chunking_version,
      publication: rawPub,
    });
    resolved.set(citation.chunkId, citation);
  }

  return resolved;
}
