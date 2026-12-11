// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";

/** Temporary parser output, never extra database columns. */
export type SourceUnit = {
  number: number;
  text: string;
  boundary: string;
  anchor: string | null;
};

export type ChunkDraft = {
  start_unit: number;
  end_unit: number;
  start_anchor: string | null;
  end_anchor: string | null;
  text: string;
};

/** Existing ERD fields only. No schema/migration is defined here. */
export type PublicationMetadata = {
  title: string;
  publication_type: "scripture" | "byu_speech" | "church_publication";
  author: string | null;
  source_url: string;
  fetch_url: string | null;
  language: string;
  edition: string | null;
  scripture_type: string | null;
  scripture_book: string | null;
  scripture_chapter_or_section: number | null;
  speech_date: string | null;
};

export type ParsedSource = {
  publication: PublicationMetadata;
  units: readonly SourceUnit[];
  expectedUnitCount: number;
};

export interface SourceParser<Input = void> {
  readonly version: number;
  parse(input: Input): ParsedSource | Promise<ParsedSource>;
}

export interface ChunkingStrategy {
  readonly version: number;
  readonly publicationType: PublicationMetadata["publication_type"];
  readonly separator: string;
  chunk(units: readonly SourceUnit[]): ChunkDraft[];
}

export type RecordIdentity = {
  publicationId: string;
  createdAt: string;
  chunkId(index: number): string;
};
