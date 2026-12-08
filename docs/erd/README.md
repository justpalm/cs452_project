# ERD reference

[Gospel Library AI ERD](gospel-library-ai.pdf) is the user-supplied Lucidchart PDF
export, saved unchanged from `Downloads/ERD Diagram Gospel Library AI.pdf` on
2026-12-05. The original file is preserved. SHA-256:
`46f6025fed1904466fa417762ead9ec80d44f8d66c54168b81ce82efc4c51335`.
Its single page was text-extracted and visually inspected.

Use this repository copy for entity fields and relationships, including local
examples. It contains USERS, CONVERSATIONS, MESSAGES, PUBLICATIONS, CONTENT_CHUNKS
and CITATIONS. One publication is one scripture chapter/section or BYU speech;
chunks link through `publication_id`. The current sample uses precisely the 13
PUBLICATIONS fields and 13 CONTENT_CHUNKS fields shown, not additional columns.
`embedding` is not marked NOT NULL in the export; it remains null in the
unembedded local sample. No application tables or migrations were created.

Later explicit decisions in [decisions.md](../decisions.md) supersede older
planning notes in the export: scripture chunks are three whole verses, BYU
grouping targets at least 800 cleaned characters rather than two paragraphs,
the chosen embedding model is OpenAI `text-embedding-3-small` at 1536 dimensions,
and permission/course AI-use authorization was confirmed by the user. The export
already shows integer processing configuration references. The new
[registry](../../frontend/src/server/ingestion/registry.ts) defines the sample's
independent parser/chunker/embedding IDs as 1 for Moroni and 2 for Uchtdorf;
no schema migration is implied. The shared ingestion record builder uses these
same exported field names for both sources without adding columns.

The local PDF fetch location belongs in `PUBLICATIONS.fetch_url`, not chunk page
coordinates. Canonical display references and verse-specific citation links are
derived from publication metadata and chunk boundaries rather than stored again.

For a later ERD revision, replace the snapshot only with the user's revised
export, update its provenance here, and reconcile implementation discrepancies.
