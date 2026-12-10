// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { createHash } from "node:crypto";
import { paragraphDrafts, searchableUnits, type planScriptureExpansion } from "./scripture-expansion.ts";
import { scriptureChunkingStrategy } from "./scripture-chunks.ts";
import type { ChunkingStrategy, SourceUnit } from "./types.ts";

export const expansionPlanSha256 = "953c879935c253eb307c013c6a91df8c4dbce28c91176cd419d89d43290cd45e";
export const expansionCollectionSha256 = "7fba2e71abb4ec71c86c3ba28dc792b5a1838f0c19cf34642e6d0e88de2d762f";
export const workCreatedAt = "2026-12-09T00:00:00.000Z";
export type WorkPublication = {
  id: string; title: string; publication_type: "scripture" | "byu_speech";
  author: string | null; source_url: string; fetch_url: string | null;
  language: string; edition: string | null; speech_date: string | null; created_at: string;
};
export type WorkChunk = {
  id: string; publication_id: string; book: string | null; chapter: number | null;
  start_unit: number; end_unit: number; start_anchor: string | null; end_anchor: string | null;
  embedding: number[] | null; content_hash: string; parser_version: number;
  chunking_version: number; embedding_model: number; created_at: string; retired_at: string | null;
};
export type ExpansionPlan = ReturnType<typeof planScriptureExpansion>;
export type CollectedPage = { path: string; units: SourceUnit[]; supplements: SourceUnit[] };
export const paragraphChunkingStrategy: ChunkingStrategy = {
  version: 3, publicationType: "scripture", separator: "\n\n", chunk: paragraphDrafts,
};

export function stableWorkId(value: string): string {
  const hex = createHash("sha256").update(value).digest("hex").slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
export function requireHash(bytes: Uint8Array, expected: string): void {
  if (createHash("sha256").update(bytes).digest("hex") !== expected) throw new Error("Retained artifact fingerprint mismatch");
}
export function workSourceKey(id: string, book: string | null, chapter: number | null, chunker: number) {
  return `${id}/${book ?? ""}/${chapter ?? ""}/${chunker}`;
}
export function expansionWork(collection: string): WorkPublication {
  const titles: Record<string, string> = { "dc-testament": "Doctrine and Covenants", pgp: "Pearl of Great Price", ot: "Old Testament", nt: "New Testament" };
  if (!Object.hasOwn(titles, collection)) throw new Error("Unsupported expansion collection");
  return { id: stableWorkId(`scripture-work:${collection}:eng:official-study`), title: titles[collection],
    publication_type: "scripture", author: null,
    source_url: `https://www.churchofjesuschrist.org/study/scriptures/${collection}?lang=eng`,
    fetch_url: null, language: "eng", edition: "Official Church study scriptures (retained 2026-12-08)",
    speech_date: null, created_at: workCreatedAt };
}

/** Exact current ERD rows; text/collection labels are not new database columns. */
export function expansionRecords(plan: ExpansionPlan) {
  const publications = ["dc-testament", "pgp", "ot", "nt"].map(expansionWork);
  const content_chunks: WorkChunk[] = [];
  const inputs: { chunkId: string; text: string; configurationId: number; tokens: number }[] = [];
  for (const page of plan.pages) {
    const [collection, sourceBook, chapterToken] = page.path.split("/");
    const work = expansionWork(collection);
    const facsimile = chapterToken.startsWith("fac-");
    const book = facsimile ? "abr-fac" : sourceBook;
    const chapter = Number(facsimile ? chapterToken.slice(4) : chapterToken);
    if (!Number.isSafeInteger(chapter) || chapter < 1) throw new Error("Invalid retained page chapter");
    for (const draft of page.chunks) {
      const paragraph = draft.unitKind === "paragraph";
      const id = stableWorkId(`expansion-v2:${page.path}:${draft.unitKind}:${draft.start_anchor}:${draft.end_anchor}`);
      content_chunks.push({ id, publication_id: work.id, book, chapter,
        start_unit: draft.start_unit, end_unit: draft.end_unit,
        start_anchor: paragraph ? draft.start_anchor : null, end_anchor: paragraph ? draft.end_anchor : null,
        embedding: null, content_hash: draft.contentHash, parser_version: paragraph ? 5 : 6,
        chunking_version: paragraph ? 3 : 1, embedding_model: paragraph ? 3 : 1,
        created_at: workCreatedAt, retired_at: null });
      inputs.push({ chunkId: id, text: draft.text, configurationId: paragraph ? 3 : 1, tokens: draft.tokens });
    }
  }
  if (new Set(content_chunks.map((c) => c.id)).size !== content_chunks.length) throw new Error("Duplicate expansion IDs");
  return { publications, content_chunks, inputs };
}

export function expansionStreams(page: ExpansionPlan["pages"][number], collected: CollectedPage) {
  const excluded = new Set(page.excludedUnits.map((unit) => unit.anchor!));
  const streams = [];
  const primary = searchableUnits(collected.units, excluded);
  const supplemental = searchableUnits(collected.supplements, excluded);
  const special = page.path.includes("/od/") || page.path.includes("/fac-");
  if (primary.length) streams.push({ units: special ? primary : primary.map(u => ({ ...u, anchor: null })), chunker: special ? paragraphChunkingStrategy : scriptureChunkingStrategy, parserVersion: special ? 5 : 6 });
  if (supplemental.length) streams.push({ units: supplemental, chunker: paragraphChunkingStrategy, parserVersion: 5 });
  return streams;
}
