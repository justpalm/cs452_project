# Development roadmap

## Current milestone

Milestone 3: ingestion preparation, with citation utilities and a bounded local
Moroni 7 extraction/chunking sample.
Milestone 2's simulated interface was accepted as done by the user; aesthetic
changes are deferred. Milestone 1 connectivity was reverified on 2026-12-04
(user report). An offline preparation pipeline exists; embeddings and database
ingestion remain unimplemented.

## Completed work

- Reviewed the shared roadmap and the ERD's six entities and design notes.
- Recorded the selected stack and the adapted single-application structure.
- Initialized the local Git repository on `main` (no commit or remote yet).
- Created the Next.js/React/TypeScript application with Tailwind and shadcn/ui.
- Installed Supabase and Vercel AI SDK dependencies and added an optional,
  server-only database client factory.
- Added a startup page, an interactive server check, environment examples,
  migration/seed locations, and ingestion/retrieval/generation boundaries.
- Protected secrets, dependencies, build outputs, and local datasets from Git.
- Connected the existing development Supabase project and enabled pgvector 0.8.2.
- Applied the versioned extension/readiness migration and verified vector distances
  and nearest-neighbor ordering as the anonymous application role.
- Added a server-only database readiness check and a home-page connection button;
  verified browser-to-server-to-PostgreSQL communication without stored test data.

## Architectural decisions

On 2026-12-04, recorded the user's choice to retain parsing, chunking and
embedding configuration references as positive integer IDs on each chunk.
Definitions belong in a shared immutable registry documented in the
[README](../README.md#ingestion-and-indexing-strategy), with shared code
configuration when ingestion is implemented. IDs/settings remain unassigned;
lookup tables are optional. This is documentation only: the last verified
Lucidchart field types are text and need updating before schema implementation.
No application tables, migrations, ingestion code or milestone status changed.

ERD edits on 2026-12-03: updated PUBLICATIONS (13 fields), CONTENT_CHUNKS
(13 fields after redundancy cleanup) and MESSAGES (six fields) directly in Lucidchart, including
structured references, locator/version metadata and message ordering. Updated
the design notes and verified all 12 canvas items after reloading. No application
tables or migrations were changed. Before implementation, settle embedding
configuration, BYU paragraph parsing, source permissions and Auth/RLS; translate
the diagram's source/range/uniqueness rules into database constraints. This work
does not complete an ingestion or persistence milestone.

The redundancy review removed generated chunk labels, derived locator type,
chunk ordering index and per-row embedding dimensions. Display labels and order
come from publication metadata plus inclusive whole-verse/paragraph boundaries;
vector dimensions will be fixed at migration time. Updated entity rows and notes
persisted after reloading Lucidchart. Sub-unit splitting requires finer locators.

The source corpus is limited to scriptures (the Standard Works) and BYU Speeches,
as confirmed by the user on 2026-12-03. The initial agreed policy is three-verse
scripture chunks and BYU paragraph groups accumulating at least 800 cleaned
characters, restarting at headings. Neighboring units are added only at retrieval.
Scripture text comes from local PDFs with deterministic citation URLs; BYU uses
verified speech URLs and runtime passage extraction. Exact parser rules, strategy
IDs and content-change handling remain unresolved. These are design decisions,
not implemented ingestion.

Use one Next.js application for React pages, HTTP routes, and server modules.
Use Supabase/PostgreSQL with pgvector for the planned persistence and retrieval
layer. Detailed rationale and unresolved schema choices are in
[decisions.md](./decisions.md).

## Blockers

No blocker remains for the PostgreSQL/pgvector setup. Application tables,
authentication policies, and embedding configuration still need implementation
decisions before persistence and ingestion. Local application startup does not
require keys; database readiness does.

## Next steps

1. Verify edition/permission evidence and course AI-use rules; define repeatable
   extraction and passage locators for Moroni 7 from the supplied PDF and the
   Uchtdorf BYU speech. Implement parsing/chunking separately from citation links.
2. Settle normalization, long-unit limits and immutable registry definitions;
   choose an embedding provider, configuration/dimensions and cost ceiling.
3. Revisit the ERD and access boundaries before persistence; reconcile integer
   IDs, constraints and Auth/RLS requirements before any application migrations.
4. Prove idempotent ingestion on the tiny sample, then implement independently
   testable retrieval/context expansion and generation before corpus expansion.

## Milestones

1. Foundation: frontend, backend, and database communicate.
2. Interface: users can interact with a simulated application.
3. Ingestion: permitted materials process and index consistently.
4. Retrieval: queries return relevant passages with valid references.
5. AI integration: answers include grounded summaries and clickable citations.
6. Evaluation: verify accuracy, performance, costs, and error handling.

## Verification

Verified on 2026-12-03:

- `npm run lint`: passed.
- `npm run typecheck`: passed.
- `npm run build`: passed; the home page, health endpoint, and icon compile.
- `npm ci --dry-run --ignore-scripts --offline`: passed dependency-plan validation.
- Production server smoke check: the home page renders and its check button
  reports a successful connection to `/api/health`.
- Browser fetch of `/api/health`: returned `status: ok` and the expected service.
- Confirmed `.env.local` and dependencies are ignored, while `.env.example` is visible to Git.

Additional verification on 2026-12-03 (America/Denver):

- `npm run lint`, `npm run typecheck`, and `npm run build`: passed after the
  database-readiness changes.
- Supabase recorded migration `20261204062616` (`enable_pgvector`). pgvector
  0.8.2 is installed in `extensions`.
- SQL tests as `anon`: identical/orthogonal/opposite cosine distances 0/1/2,
  Euclidean distance 5, and nearest-vector ordering passed. No fixtures persisted.
- Confirmed the readiness function uses caller privileges, an empty search path,
  and an explicit anonymous execute grant.
- Production server: `/api/health` returned 200 with missing database settings;
  `/api/health/database` returned a generic 503. With the development project's
  publishable configuration, readiness returned 200 with database and pgvector `ok`.
- Browser button reported "Database connected. Vector comparison checks passed."
- Confirmed the configured local environment file is ignored by Git.

Live database connectivity is verified. Application data persistence and AI calls
are not implemented or implied by this check.

This roadmap is separate from the daily class project log. Record verified work
and explicit user reports; do not mark planned features complete.

## Interface progress — 2026-12-04

- **Current milestone:** Milestone 2 simulation implemented; personal review pending.
- **Completed work:** Responsive ChatGPT-style workspace, temporary conversation
  history, new/switch conversation behavior, input and fixed mock replies,
  clickable reference cards, and scriptures (Standard Works)/BYU Speeches filters.
  Balanced is the only workflow; all replies are explicitly mock.
- **Architectural decisions:** React-memory state and a separate pure fixture
  module; no API, database or AI calls from the chat. Filters affect new replies
  only. Preserved foundation health controls at `/status`. No schema changes.
- **Blockers:** No implementation blocker for this bounded simulation. Course
  AI-use rules and any additional external design requirements were requested
  but not supplied during implementation. Authenticated reference access was
  unavailable (browser host unavailable; fallback browser redirected to login).
  The local roadmap/decisions supplied the implemented requirements.
- **Next steps:** Student review, reconcile any additional design feedback, then
  resolve permitted content access and schema decisions before ingestion work.

### Interface verification

- `npm ci`: succeeded, audit reported zero vulnerabilities.
- `npm run lint`, `npm run typecheck`, `npm run build`: passed.
- Browser checks: example submit produces two cards; scripture-only and
  BYU-only replies contain only the selected source; changing filters preserves
  earlier cards; no-source and whitespace submissions blocked; Enter sends and
  Shift+Enter inserts a newline; new/switch restores separate histories; refresh
  resets history; input has a 2,000-character limit.
- Independent headless Edge checks and screenshot inspection: desktop 1440px
  and mobile 390px layouts, stacked cards, mobile history open/select/close,
  and a 2,000-character unbroken question without horizontal overflow.
  No browser runtime errors or console warnings/errors observed in these checks.
- `/status` renders the preserved health control. Database readiness was not
  reverified in this worktree (local credentials were not copied).
- Both hand-picked reference URLs were opened and their title/metadata checked.
  No source corpus or embeddings were downloaded or indexed.

## Citation preparation progress - 2026-12-05

- **Current milestone:** Milestone 3, partially implemented citation-link step.
- **Completed work:** Network-free Book of Mormon citation builder with numeric,
  book/chapter and supplied verse-bound validation; BYU text-fragment builder with
  section/full-speech alternatives; offline example command and focused tests.
  Validation: all 9 citation tests, offline example, lint, typecheck and production
  build passed on 2026-12-05. No new live browser checks were run for this utility step.
  Previous local previews covered Moroni 7 and the selected Uchtdorf speech;
  supplied PDF copies and preview artifacts remain ignored by Git.
- **Architectural decisions:** No source-text database storage; use local scripture
  PDFs and verified BYU URLs for future text resolution. Preserve paragraph
  locators separately from browser citation targets. No live browser-success
  detection is implied by returned fallback links.
- **Blockers:** Course AI-use rules and permission evidence remain unrecorded.
  Production PDF resolution, exact extraction/counting, embedding configuration,
  schema/constraints and Auth/RLS still need decisions or implementation.
- **Next steps:** Implement the small sample's parsing, grouping and deterministic
  resolution; keep embedding and database work separate. Milestone 3 is not done.

## Moroni 7 sample preparation - 2026-12-05

- **Current milestone:** Milestone 3, local sample preparation only; not complete.
- **Completed work:** Extracted all 48 Moroni 7 verses from the supplied 2013
  Triple Combination PDF; validated numbering, page provenance, final-verse
  continuation and Chapter 8 exclusion. Prepared 16 disjoint three-verse chunks
  with exact references, citation URLs and text/source hashes. Rendered and
  inspected all five source pages and reviewed 25 line-wrap repairs. Four parser
  tests, 13 citation/chunking tests, sample integrity checks, lint and direct
  TypeScript checking passed. Next.js build/type-generation deliberately skipped
  because these may load local environment files excluded by this task.
- **Architectural decisions:** PDF-specific offline Python tool feeds a reusable
  server-only TypeScript whole-verse chunker. Generated passage text stays under
  ignored `data/samples/moroni-7/`. Future model selected by user:
  OpenAI `text-embedding-3-small`, 1536 dimensions; no vectors generated.
- **Blockers:** Previous permission/course-policy questions are superseded by the
  user's explicit confirmation, recorded in AGENTS.md; do not ask again for the
  authorized scope. No blocker remains for this bounded sample. Production
  registry IDs, tokenizer/input-limit policy, general source adapters, deployed
  text access and persistence remain unimplemented, outside this step.
- **Next steps:** Student review of the [sample and rules](moroni-7-sample.md),
  then separately authorize embedding/API work if desired. Finalize immutable
  configurations/token handling before assigning registry IDs; revisit ERD and
  persistence access controls before any database work. No secrets inspected,
  credentials verified, paid calls, network ingestion, database writes or commits.

## ERD alignment and citation strategy refactor - 2026-12-05

- **Current milestone:** Milestone 3 preparation; retrieval work remains on hold.
- **Completed work:** Saved and inspected the user-supplied ERD PDF under
  [docs/erd/](erd/README.md). Corrected the sample to one publication and 16 linked
  content chunks with exact ERD fields. Removed sample page previews, page/line
  metadata, derived labels and duplicated fields. Scripture/BYU URL strategies
  preserve the existing API and behavior; offline tests also demonstrate adding
  a third strategy without modifying the dispatcher.
- **Architectural decisions:** Derive citation URLs from publication metadata and
  verse boundaries; no redundant chunk URL/display field. Separate minimal
  temporary verse text from ERD-shaped records. Assigned parser/chunker/embedding
  ID 1 in independent immutable registries; null embeddings are not fake vectors.
  The local PDF's file URL is a sample-only fetch locator. Stable fixture UUIDs
  and creation times are preserved on identical re-runs.
- **Blockers:** No blocker for this correction. Token counting, embedding calls,
  production ID/lifecycle handling, application tables and real retrieval remain
  unimplemented. No secrets or database/API connections were used.
- **Next steps:** Personal review, then separately scoped embedding/retrieval
  implementation. Do not treat the mock chat or null-vector sample as proof of
  working semantic retrieval. Follow the saved ERD for future records/examples.

## Uchtdorf sample preparation - 2026-12-05

- **Current milestone:** Milestone 3 source preparation; no live retrieval yet.
- **Completed work:** Prepared the selected 2025-04-15 Uchtdorf speech as one
  ERD-shaped publication and 21 linked chunks covering 78 paragraphs in seven
  sections. Preserved both attached lists; excluded footnotes and copyright
  footer. Verified title/date/author, real heading anchors, exact fields,
  source/text hashes, range coverage and 800-character grouping.
- **Architectural decisions:** Retain one public unauthenticated HTML snapshot;
  reprocessing is offline. Parser/chunker/embedding configuration IDs 2 preserve
  existing ID 1 definitions. Unicode code-point counts include separators;
  paragraph/list units stay whole, with short section-final chunks retained.
- **Blockers:** None for this bounded preparation. Embedding/token-limit
  enforcement, database ingestion, retrieval and generation remain unimplemented.
- **Next steps:** Review [the sample and reproducible commands](uchtdorf-sample.md),
  then continue with separately scoped embeddings/retrieval. No paid API calls,
  credentials, schema/database changes or source-filter expansion occurred.

## Shared ingestion preparation pipeline - 2026-12-05

- **Current milestone:** Milestone 3, offline ingestion preparation only. Step 5
  (embedding implementation) explicitly excluded by the user.
- **Completed work:** Introduced shared SourceParser/ChunkingStrategy contracts,
  source-unit/draft types, one async coordinator, ordinary boundary-check functions
  and one exact-ERD record builder. Both existing sample commands now invoke the
  actual offline Python parsers inside the coordinator and select their chunking
  strategies through configuration. Preserved legacy chunker APIs and citation
  strategies. Both sample files match their pre-refactor SHA-256 byte-for-byte:
  16 Moroni and 21 Uchtdorf chunks, unchanged IDs/timestamps/content hashes.
- **Architectural decisions:** Compose parser and chunking strategies, not a
  central source switch or inheritance hierarchy. Freeze temporary units before
  strategy execution and reject dropped/overlapping/rewritten/cross-boundary output.
  Temporary text stays out of ERD records. Existing immutable processing IDs did
  not change because extraction/grouping behavior did not change.
- **Validation:** 27 Node tests and nine Python parser tests passed; both sample
  integrity checks passed. Lint and direct TypeScript checking passed. Baseline
  tests exposed one stale import after the citation interface was renamed; updated
  that test and documentation to preserve the existing rename. Full Next.js build
  and type-generation wrappers remain excluded to avoid environment-file reads.
- **Blockers:** None for this refactor. General source parsers, token counting,
  embedding calls, database storage and production lifecycle remain unimplemented.
- **Next steps:** Student review of the [pipeline structure](../frontend/src/server/ingestion/README.md),
  then choose the next separately scoped step. No network, secrets, embeddings,
  provider scaffolding, database/schema changes, retrieval work or commits.
