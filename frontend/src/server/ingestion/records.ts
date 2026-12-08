// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { createHash } from "node:crypto";
import type { ChunkDraft, PublicationMetadata, RecordIdentity } from "./types.ts";

export type ProcessingVersions = { parser: number; chunker: number; embedding: number };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function checkUrl(value: string, localAllowed = false): void {
  const url = new URL(value);
  if (url.username || url.password || (url.protocol !== "https:" && !(localAllowed && url.protocol === "file:"))) {
    throw new RangeError("Expected a credential-free source location");
  }
}

export function checkPublication(metadata: PublicationMetadata): void {
  for (const value of [metadata.title, metadata.source_url, metadata.language]) {
    if (typeof value !== "string" || !value.trim() || value !== value.trim()) throw new RangeError("Missing publication metadata");
  }
  checkUrl(metadata.source_url);
  if (metadata.fetch_url !== null) {
    if (typeof metadata.fetch_url !== "string") throw new RangeError("Invalid fetch URL");
    checkUrl(metadata.fetch_url, true);
  }
  for (const value of [metadata.author, metadata.edition, metadata.scripture_type, metadata.scripture_book]) {
    if (value !== null && (typeof value !== "string" || !value.trim())) throw new RangeError("Invalid optional publication metadata");
  }
  const chapter = metadata.scripture_chapter_or_section;
  if (chapter !== null && (!Number.isSafeInteger(chapter) || chapter < 1)) throw new RangeError("Invalid chapter/section");
  if (metadata.speech_date !== null && (typeof metadata.speech_date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(metadata.speech_date) ||
      !Number.isFinite(Date.parse(metadata.speech_date)) ||
      new Date(metadata.speech_date).toISOString().slice(0, 10) !== metadata.speech_date)) {
    throw new RangeError("Invalid speech date");
  }
}

/** Maps temporary drafts to the existing ERD. No I/O, embeddings or passage-text column. */
export function buildIngestionRecords(
  metadata: PublicationMetadata,
  drafts: readonly ChunkDraft[],
  versions: ProcessingVersions,
  identity: RecordIdentity,
) {
  if (!uuid.test(identity.publicationId) || !Number.isFinite(Date.parse(identity.createdAt))) {
    throw new RangeError("Invalid publication identity or creation timestamp");
  }
  const publication = {
    id: identity.publicationId,
    title: metadata.title, publication_type: metadata.publication_type, author: metadata.author,
    source_url: metadata.source_url, fetch_url: metadata.fetch_url,
    language: metadata.language, edition: metadata.edition,
    scripture_type: metadata.scripture_type, scripture_book: metadata.scripture_book,
    scripture_chapter_or_section: metadata.scripture_chapter_or_section,
    speech_date: metadata.speech_date, created_at: identity.createdAt,
  };
  const ids = new Set<string>();
  const content_chunks = drafts.map((draft, index) => {
    const id = identity.chunkId(index);
    if (!uuid.test(id) || ids.has(id.toLowerCase())) throw new RangeError("Invalid or duplicate chunk UUID");
    ids.add(id.toLowerCase());
    return {
      id, publication_id: publication.id,
      start_unit: draft.start_unit, end_unit: draft.end_unit,
      start_anchor: draft.start_anchor, end_anchor: draft.end_anchor,
      embedding: null,
      content_hash: createHash("sha256").update(draft.text, "utf8").digest("hex"),
      parser_version: versions.parser, chunking_version: versions.chunker, embedding_model: versions.embedding,
      created_at: identity.createdAt, retired_at: null,
    };
  });
  return { publications: [publication], content_chunks };
}
