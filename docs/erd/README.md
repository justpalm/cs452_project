# ERD reference

## Current authoritative design

[ERD Diagram Gospel Library AI (2).pdf](./ERD%20Diagram%20Gospel%20Library%20AI%20%282%29.pdf)
is the user-confirmed design (2026-12-08). Read it before entity, migration or
record-example work; do not ask the user to select an ERD again or replace it
without their revised export.

SHA-256: `a3879171884e769ba9f31ab41f69b30e57580c2e406f153a6bcdd4c557443eab`.
Previously text-extracted and visually inspected; not re-rendered by the
2026-12-09 documentation cleanup.

**Known mismatch:** current PDF puts `book` and `chapter` on CONTENT_CHUNKS;
implemented storage keeps scripture metadata on PUBLICATIONS. The design choice
is settled, but schema/record reconciliation still needs a bounded implementation
task. Do not claim that a migration or hosted verification has occurred.

## Policies that supersede older diagram notes

- Corpus: Standard Works and BYU Speeches; user-attested AI/source permissions.
- Three-whole-verse scripture chunks; BYU paragraphs accumulate at least 800
  cleaned Unicode code points. Special scripture prose has a separate policy.
- OpenAI `text-embedding-3-small`, 1536 dimensions; immutable integer processing
  configurations defined in the [registry](../../frontend/src/server/ingestion/registry.ts).
- No stored passage text, PDF-page metadata, duplicate publication fields or
  derived chunk labels. Different permitted content location belongs in
  `PUBLICATIONS.fetch_url`; public citation destination in `source_url`.
- Exact rules and current constraints: [decisions](../decisions.md).
  Current progress: [roadmap](../roadmap.md).

## Provenance

This replaces the removed `gospel-library-ai.pdf` export supplied 2026-12-05
(historical SHA-256:
`46f6025fed1904466fa417762ead9ec80d44f8d66c54168b81ce82efc4c51335`).
Original samples/storage followed that older 13-publication-field /
13-chunk-field design; do not confuse it with the current PDF or restore it.

Original [Lucidchart](https://lucid.app/lucidchart/766fadc5-84b4-46b8-a967-a885f66e4807/edit?viewport_loc=-39%2C-135%2C1593%2C732%2C0_0&invitationId=inv_e2412795-89ea-41aa-b2fc-de21144eba3e)
was inspected on 2026-12-03. The local export avoids routine browser/login work.
For a future user-supplied revision, update provenance and reconcile implementation
while preserving existing records and citation targets.
