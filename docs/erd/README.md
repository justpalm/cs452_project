# ERD reference

## Current authoritative design

The user confirmed on 2026-12-08: "Whatever ERD that is in the program right now
is the correct one." The current repository export is
[ERD Diagram Gospel Library AI (2).pdf](./ERD%20Diagram%20Gospel%20Library%20AI%20%282%29.pdf).
Its SHA-256 is
`a3879171884e769ba9f31ab41f69b30e57580c2e406f153a6bcdd4c557443eab`.
The export was text-extracted and visually inspected during remaining-scripture
preparation. It supersedes the older PDF described below. Do not ask the user to
choose an ERD again, restore the deleted old snapshot, or replace this export.

The current export puts `book` and `chapter` on CONTENT_CHUNKS; the implemented
storage migration still keeps scripture metadata on PUBLICATIONS. That is an
implementation reconciliation task, not an unresolved choice of design. No schema
change or live database verification was performed for this documentation update.
Continue to follow later explicit source/chunking/model decisions and preserve
existing records while implementing the confirmed design in an authorized task.

## Earlier export and sample history

The older `gospel-library-ai.pdf` was the user-supplied Lucidchart PDF
export, saved unchanged from `Downloads/ERD Diagram Gospel Library AI.pdf` on
2026-12-05. It has since been superseded and removed in the user's working tree.
Historical SHA-256:
`46f6025fed1904466fa417762ead9ec80d44f8d66c54168b81ce82efc4c51335`.
Its single page was text-extracted and visually inspected.

That earlier export contained USERS, CONVERSATIONS, MESSAGES, PUBLICATIONS, CONTENT_CHUNKS
and CITATIONS. One publication was one scripture chapter/section or BYU speech;
chunks linked through `publication_id`. The original preparation sample used precisely the 13
PUBLICATIONS fields and 13 CONTENT_CHUNKS fields shown, not additional columns.
`embedding` is not marked NOT NULL in the export; it remains null in the
unembedded local sample. No application tables or migrations had been created at
that historical stage; later storage work is recorded in the project roadmap.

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
