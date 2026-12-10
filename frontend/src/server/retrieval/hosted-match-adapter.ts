// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { isDeepStrictEqual } from "node:util";
import { checkPublication } from "../ingestion/records.ts";
import type { PublicationMetadata } from "../ingestion/types.ts";
import { validateHostedMatches, type QueryOptions } from "./question-search.ts";

const publicationFields = ["id", "title", "publication_type", "author", "source_url",
  "fetch_url", "language", "edition", "speech_date", "created_at"];
const chunkFields = ["id", "publication_id", "book", "chapter", "start_unit", "end_unit",
  "start_anchor", "end_anchor", "content_hash", "parser_version", "chunking_version",
  "embedding_model", "created_at", "retired_at"];

function exactFields(value: unknown, fields: readonly string[]): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    isDeepStrictEqual(Object.keys(value).sort(), [...fields].sort());
}

/** Project the current collection/chunk ERD into the existing passage resolver's
 * chapter-level read model. Keep real database IDs; never rewrite stored records.
 * Only registered, hash-pinned sources can supply the derived chapter metadata.
 */
export function adaptHostedMatches(rows: unknown, options: QueryOptions,
  registered: readonly PublicationMetadata[]) {
  if (!Array.isArray(rows)) throw new Error("Hosted search returned an invalid result count");
  const projected = rows.map((row: unknown) => {
    if (!exactFields(row, ["publication", "chunk", "similarity"])) {
      throw new Error("Hosted search returned an invalid record shape");
    }
    // Retain compatibility with the original sample/chapter schema and all its checks.
    if (!exactFields(row.publication, publicationFields)) return row;
    if (!exactFields(row.chunk, chunkFields)) throw new Error("Hosted search returned an invalid record shape");
    const publication = row.publication;
    const { book, chapter, ...chunk } = row.chunk;
    checkPublication({ ...publication, scripture_type: null, scripture_book: null,
      scripture_chapter_or_section: null } as PublicationMetadata);
    let source: PublicationMetadata | undefined;
    if (publication.publication_type === "scripture") {
      if (publication.title !== "Book of Mormon" ||
          publication.source_url !== "https://www.churchofjesuschrist.org/study/scriptures/bofm?lang=eng" ||
          typeof book !== "string" || !Number.isSafeInteger(chapter) || (chapter as number) < 1) {
        throw new Error("Hosted scripture collection or chapter is not registered");
      }
      source = registered.find((candidate) => candidate.publication_type === "scripture" &&
        candidate.scripture_type === "bofm" && candidate.scripture_book === book &&
        candidate.scripture_chapter_or_section === chapter &&
        // Parser 1 is the original Moroni PDF; parser 3 is the official web snapshot.
        (chunk.parser_version === 1 ? candidate.edition === "English Triple Combination, printed 6/2013"
          : candidate.edition === "Official Church study scriptures"));
    } else if (publication.publication_type === "byu_speech" && book === null && chapter === null) {
      source = registered.find((candidate) => candidate.publication_type === "byu_speech" &&
        candidate.source_url === publication.source_url && candidate.title === publication.title);
    }
    if (!source || source.language !== publication.language || source.author !== publication.author ||
        source.speech_date !== publication.speech_date) {
      throw new Error("Hosted publication is not a registered source");
    }
    return {
      publication: { ...source, id: publication.id, created_at: publication.created_at },
      chunk,
      similarity: row.similarity,
    };
  });
  // Preserve strict IDs, ranges, versions, scope, no-vector, ordering and duplicate checks.
  return validateHostedMatches(projected, options);
}
