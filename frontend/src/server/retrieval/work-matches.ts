// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import type { ParsedSource, ChunkingStrategy } from "../ingestion/types.ts";
import { expansionWork } from "../ingestion/work-corpus.ts";
import { studyPublicationId, studyPublicationUrl } from "../ingestion/study-corpus.ts";
export type RetainedSource = { parsed: ParsedSource; parserVersion: number; chunker: ChunkingStrategy };
const workFields = "id title publication_type author source_url fetch_url language edition speech_date created_at".split(" ");
const chunkFields = "id publication_id book chapter start_unit end_unit start_anchor end_anchor content_hash parser_version chunking_version embedding_model created_at retired_at".split(" ");
function fields(value: unknown, expected: string[]): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).sort().join() !== [...expected].sort().join()) throw new Error("Invalid work search record shape");
}
/** Derived chapter context is transient; never re-add it to publication rows. */
export function adaptWorkMatches(rows: unknown, sources: Map<string, RetainedSource>) {
  if (!Array.isArray(rows)) throw new Error("Expected work search rows");
  const selected = new Map<string, RetainedSource>();
  const adapted = rows.map(row => {
    fields(row, ["publication", "chunk", "similarity"]);
    fields(row.publication, workFields); fields(row.chunk, chunkFields);
    const p = row.publication, c = row.chunk;
    if (p.id !== c.publication_id || p.language !== "eng") throw new Error("Work identity/language mismatch");
    let key: string;
    if (p.publication_type === "scripture") {
      const match = typeof p.source_url === "string" && p.source_url.match(/^https:\/\/www\.churchofjesuschrist\.org\/study\/scriptures\/(bofm|dc-testament|pgp|ot|nt)\?lang=eng$/);
      if (!match || typeof c.book !== "string" || !/^[a-z0-9-]+$/.test(c.book) ||
          !Number.isSafeInteger(c.chapter) || (c.chapter as number) < 1) throw new Error("Invalid work locator");
      const collection = match[1];
      const expected = collection === "bofm" ? "0110508a-e9cb-3114-fbca-662546cbbf39" : expansionWork(collection).id;
      if (p.id !== expected) throw new Error("Unregistered scripture work");
      key = `${collection}/${c.book === "abr-fac" ? `abr/fac-${c.chapter}` : `${c.book}/${c.chapter}`}/${c.chunking_version}`;
    } else if (p.publication_type === "church_publication") {
      const versionedStudyWork = (c.chunking_version === 6 && c.embedding_model === 6) ||
        (c.chunking_version === 7 && c.embedding_model === 7);
      if (p.id !== studyPublicationId || p.source_url !== studyPublicationUrl ||
          typeof c.book !== "string" || !Number.isSafeInteger(c.chapter) || (c.chapter as number) < 1 ||
          c.parser_version !== 9 || !versionedStudyWork) throw new Error("Invalid Study Resources work/locator");
      key = `study/${c.book}/${c.chapter}/${c.chunking_version}`;
    } else {
      if (p.publication_type !== "byu_speech" || c.book !== null || c.chapter !== null) throw new Error("Unsupported work source");
      key = String(p.id);
    }
    const source = sources.get(key);
    if (!source) throw new Error("Source page/processing policy is not registered");
    if (p.publication_type === "byu_speech" && p.source_url !== source.parsed.publication.source_url) throw new Error("Speech URL mismatch");
    selected.set(String(c.id), source);
    const { book: _book, chapter: _chapter, ...chunk } = c;
    void _book; void _chapter;
    return { publication: { ...source.parsed.publication, id: p.id, created_at: p.created_at }, chunk, similarity: row.similarity };
  });
  return { rows: adapted, sources: selected };
}
