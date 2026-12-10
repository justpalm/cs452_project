# ERD reference

[Current user-supplied export](<ERD Diagram Gospel Library AI (2).pdf>), supplied
2026-12-08, supersedes the 2026-12-05 snapshot. SHA-256:
`a3879171884e769ba9f31ab41f69b30e57580c2e406f153a6bcdd4c557443eab`.

PUBLICATIONS describes a whole scripture work per language/edition, or one speech
or Church content page. CONTENT_CHUNKS stores `book` and `chapter` for scripture,
and inclusive `start_unit` / `end_unit` verse or paragraph ranges. Chapter/section
is no longer a publication field. No passage text or derived labels are stored.

The revised entity fields are authoritative. Older explanatory notes in the PDF
still describe chapter publications and narrower source scope; those notes are
superseded by the user's 2026-12-08 instructions and [decisions](../decisions.md).

Implementation reconciliations:

- Publication types: `scripture`, `byu_speech`, `church_publication`. A Church
  manual/collection remains a local inventory; each content page is a publication.
  This keeps paragraph locators unambiguous without another entity or URL column.
- Active chunk uniqueness includes publication, book, chapter, chunking version
  and range, with NULLS NOT DISTINCT for non-scripture locators.
- Scripture collection is derived from the canonical work URL; `book` and
  `chapter` are chunk fields. All five Standard Works collections are recognized.
- Embeddings remain 1536-dimensional OpenAI text-embedding-3-small vectors.
- Existing BoM source text is mixed acquisition: Moroni 7 retains the 2013 PDF
  extraction, while other chapters use retained Church website text. Their text
  differs. The consolidated publication says `Retained English source snapshots`;
  original acquisition metadata remains in the local catalog. No edition
  equivalence or text replacement is asserted. New scripture runs require an
  explicit edition and keep editions separate.
- Existing chunk IDs and vectors remain unchanged. Superseded chunks retire,
  not delete. Conversation/citation persistence is not implemented by this work.

Original preparation files, paid artifacts and immutable processing registry IDs
remain intact. Historical migrations remain unchanged; the new migration is
[publication works](../../database/migrations/20261209010000_publication_works.sql).
