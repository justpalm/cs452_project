// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import type { ChunkingStrategy, ParsedSource } from "../ingestion/types.ts";
import { checkPublication } from "../ingestion/records.ts";
import { checkSourceUnits, checkChunkDrafts } from "../ingestion/units.ts";
import { parsers, chunkers } from "../ingestion/registry.ts";
import { citationService } from "../citations/service.ts";
import type { ScriptureReference } from "../citations/scripture-strategy.ts";
import type { Publication, VectorMatch } from "./vector-search.ts";
import { studyCitationUrl } from "../ingestion/study-corpus.ts";

/** Resolve exact matched text only, with no fetch, storage or generated claims.
 * Source loading is injected; bounded callers use the hash-pinned local parsers.
 * Neighbor context expansion/overlap merging are deliberately a later step.
 */
export function resolvePassage(match: VectorMatch, source: {
  parsed: ParsedSource;
  parserVersion: number;
  chunker: ChunkingStrategy;
}) {
  const { publication, chunk } = match;
  const { parsed, parserVersion, chunker } = source;
  const policy = (chunkers as Record<number, { source: string; separator: string }>)[chunker.version];
  if (chunk.publication_id !== publication.id || chunk.retired_at !== null ||
      !Object.hasOwn(parsers, parserVersion) || parserVersion !== chunk.parser_version ||
      !Object.hasOwn(chunkers, chunker.version) || chunker.version !== chunk.chunking_version ||
      policy.source !== chunker.publicationType || policy.separator !== chunker.separator ||
      chunker.publicationType !== publication.publication_type) {
    throw new RangeError("Passage source or processing configuration mismatch");
  }
  checkPublication(parsed.publication);
  const metadata: Partial<Publication> = { ...publication };
  delete metadata.id;
  delete metadata.created_at;
  if (!isDeepStrictEqual(parsed.publication, metadata)) throw new RangeError("Publication metadata changed");
  if (publication.publication_type !== "church_publication") checkSourceUnits(parsed.units, parsed.expectedUnitCount);
  const units = Object.freeze(parsed.units.map((unit) => Object.freeze({ ...unit })));
  const drafts = chunker.chunk(units);
  if (publication.publication_type !== "church_publication") checkChunkDrafts(units, drafts, chunker.separator);
  const draft = drafts.find((d) => d.start_unit === chunk.start_unit && d.end_unit === chunk.end_unit &&
    d.start_anchor === chunk.start_anchor && d.end_anchor === chunk.end_anchor);
  if (!draft || createHash("sha256").update(draft.text, "utf8").digest("hex") !== chunk.content_hash) {
    throw new RangeError("Passage boundaries, anchors or content hash changed");
  }
  if (publication.publication_type === "church_publication") {
    if (units.length !== parsed.expectedUnitCount || units.some((u, i) => u.number !== i + 1 || typeof u.text !== "string" || !u.text.trim())) {
      throw new RangeError("Study Resources source units changed");
    }
    const core = units.slice(draft.start_unit - 1, draft.end_unit);
    const body = core.map(u => u.text).join(chunker.separator);
    if (core.length !== draft.end_unit - draft.start_unit + 1 ||
        (draft.text !== body && !draft.text.endsWith(chunker.separator + body))) {
      throw new RangeError("Study Resources units differ from the hashed source passage");
    }
  }
  let citation: { url: string; kind: string };
  if (publication.publication_type === "church_publication") {
    const path = new URL(publication.source_url).pathname.replace("/study/scriptures/", "");
    citation = { url: studyCitationUrl(path, draft.start_anchor), kind: "study-resource" };
  } else if (publication.publication_type === "scripture" && chunk.chunking_version === 3) {
    if (!draft.start_anchor) throw new RangeError("Missing paragraph anchor");
    citation = { url: `${publication.source_url}&id=${draft.start_anchor}#${draft.start_anchor}`, kind: "scripture-paragraph" };
  } else if (publication.publication_type === "scripture") {
    const reference = { collection: publication.scripture_type, book: publication.scripture_book,
      chapter: publication.scripture_chapter_or_section,
      startVerse: chunk.start_unit, endVerse: chunk.end_unit } as ScriptureReference;
    // Existing strategy validates the supported canonical reference at runtime.
    citation = { url: citationService.build("scripture", { reference, verseCount: units.length }), kind: "verse-range" };
  } else {
    // Use a verified heading link; body-only parsed text cannot prove uniqueness
    // against pull quotes elsewhere on the live page for a text-fragment link.
    citation = citationService.build("byu_speech", {
      speechUrl: publication.source_url, sectionId: chunk.start_anchor ?? undefined,
    });
  }
  return { chunkId: chunk.id, publicationId: publication.id, title: publication.title,
    source: publication.publication_type, similarity: match.similarity,
    startUnit: chunk.start_unit, endUnit: chunk.end_unit, text: draft.text, citation,
    scriptureCollection: publication.scripture_type,
    scriptureBook: publication.scripture_book,
    scriptureChapter: publication.scripture_chapter_or_section,
    sourceUrl: publication.source_url };
}
