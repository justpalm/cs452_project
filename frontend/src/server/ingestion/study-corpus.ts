// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ChunkDraft, PublicationMetadata, SourceUnit } from "./types.ts";
import type { RetainedSource } from "../retrieval/work-matches.ts";

// The database publication uses the canonical www URL; entry citations use beta URLs.
export const studyPublicationUrl = "https://www.churchofjesuschrist.org/study/scriptures/study-helps?lang=eng";
export const studyInventoryHash = "ff13454673560403ebe9f36a5380270f6e306a06bcebd0c37f998f3aa435ec7e";
export const studyCatalogSha256 = "3f4e267e3224ed447676bf23a28703aa69cb2cab026ebb6c035bb7d758a27412";
export const studyEntryCatalogSha256 = "9946b7b2a18e9593151ea138cca42c4aeeb8639e4f8a4a089499608e9ef2f80b";
export const studyCreatedAt = "2026-12-10T07:47:57.366Z";
export function studyId(value: string) {
  const h = createHash("sha256").update(value).digest("hex");
  return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20,32)}`;
}
export const studyPublicationId = studyId("study-resources:eng:v1");
export const studyMetadata: PublicationMetadata = {
  title: "Study Resources", publication_type: "church_publication", author: "The Church of Jesus Christ of Latter-day Saints",
  source_url: studyPublicationUrl, fetch_url: null, language: "eng", edition: "Retained English Study Helps snapshots",
  scripture_type: null, scripture_book: null, scripture_chapter_or_section: null, speech_date: null,
};
export type StudyPage = { path: string; title: string; book: string; chapter: number; chunkerVersion?: 6 | 7;
  units: SourceUnit[]; chunks: ChunkDraft[]; htmlSha256: string };
export type StudyCatalogue = { inventoryHash: string; inputHash: string; pages: StudyPage[] };

export function studyCitationUrl(path: string, anchor: string | null) {
  if (!/^(?:gs|tg|bd|triple-index|bible-reference|bible-chron|harmony|jst)(?:\/[a-z0-9-]+)+$/.test(path) &&
      path !== "bofm/reference" && path !== "quad/quad/abbreviations") throw new Error("Invalid Study Resources page");
  if (anchor !== null && !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(anchor)) throw new Error("Invalid source anchor");
  return `https://beta.churchofjesuschrist.org/study/scriptures/${path}?lang=eng${anchor ? `#${anchor}` : ""}`;
}

let cachedCatalogue: Promise<StudyCatalogue> | undefined;
export async function loadStudyCatalogue(root: string): Promise<StudyCatalogue> {
  cachedCatalogue ??= (async () => {
    const bytes = await readFile(join(root, "data/imports/study-resources-v1/catalogue.json"));
    if (createHash("sha256").update(bytes).digest("hex") !== studyCatalogSha256) throw new Error("Study Resources catalogue hash mismatch");
    const legacy = JSON.parse(bytes.toString("utf8")) as StudyCatalogue;
    const entryBytes = await readFile(join(root, "data/imports/study-resources-entry-v1/catalogue.json"));
    if (createHash("sha256").update(entryBytes).digest("hex") !== studyEntryCatalogSha256) throw new Error("Study Resources entry catalogue hash mismatch");
    const entries = JSON.parse(entryBytes.toString("utf8")) as StudyCatalogue;
    if (legacy.inventoryHash !== studyInventoryHash || legacy.pages.length !== 8930 ||
        entries.inventoryHash !== studyInventoryHash || entries.pages.length !== 2342) {
      throw new Error("Incomplete Study Resources catalogue");
    }
    return { ...legacy, pages: [
      ...legacy.pages.map(page => ({ ...page, chunkerVersion: 6 as const })),
      ...entries.pages.map(page => ({ ...page, chunkerVersion: 7 as const })),
    ] };
  })();
  return cachedCatalogue;
}

export function studySources(catalogue: StudyCatalogue): Map<string, RetainedSource> {
  const sources = new Map<string, RetainedSource>();
  for (const page of catalogue.pages) {
    const version = page.chunkerVersion ?? 6;
    const key = `study/${page.book}/${page.chapter}/${version}`;
    if (sources.has(key)) throw new Error("Duplicate Study Resources locator");
    const sourceUrl = studyCitationUrl(page.path, null);
    sources.set(key, { parserVersion: 9,
      parsed: { publication: { ...studyMetadata, title: `Study Resources — ${page.title}`, source_url: sourceUrl },
        units: page.units, expectedUnitCount: page.units.length },
      chunker: { version, publicationType: "church_publication", separator: "\n\n",
        chunk: () => page.chunks.map(c => ({ ...c })) },
    });
  }
  return sources;
}
