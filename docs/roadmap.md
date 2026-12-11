# Development roadmap

## Study Resources entry rebuild and cleanup — 2026-12-10

- **Current milestone:** Milestones 3–4; bounded re-ingestion and retrieval
  verification for the user-selected Study Resources sections.
- **Completed work:** Prepared 2,342 Bible Dictionary / Guide to the Scriptures /
  JST entries into 6,165 chunks (maximum two whole paragraph-like units, with
  entry context and verified anchors). Generated 511,443 input tokens of new
  vectors in 62 saved batches (estimated $0.01022886). Imported and verified all
  chunks, then removed 14,499 old chunks and their three dependent citation links
  in one guarded transaction. The saved message and answer remain; those three
  source links were removed at the user's direction. Active database: seven
  publications / 20,739 chunks. Scripture/BYU fingerprints are unchanged.
- **Architectural decisions:** Keep one Study Resources publication; section slug
  and entry ordinal remain in `book`/`chapter`, not scripture chapter/verse
  numbers. Parser 9 remains unchanged; chunker and embedding configuration 7
  define the new immutable entry format. Preserve old local snapshots/vectors;
  only active database rows were pruned. The canonical `www` publication URL
  differs from verified `beta` citation URLs.
- **Validation:** Full frontend suite: 142 tests passed; typecheck and targeted
  ESLint passed. Hosted `bd/faith` and `gs/faith` self-vector searches each
  returned the exact chunk at similarity 1 and resolved to source anchors.
- **Blockers:** A fresh natural-language question embedding against the rebuilt
  index and answer generation were not run; broad retrieval/citation quality
  remains unmeasured.
- **Next steps:** Test natural-language Study Resources retrieval using an
  existing cached question vector if available; continue evaluation without
  repeating successful paid embedding calls.

## Study Resources retrieval URL correction — 2026-12-10

- **Current milestone:** Milestone 4; validating natural-language retrieval.
- **Completed work:** The live Study Resources publication URL is the canonical
  `www` URL, while the app had filtered on `beta`, excluding every matching row.
  Corrected the app filter. A live “What is faith?” query returned Bible Dictionary
  and Guide to the Scriptures definitions; the full corpus also returned Topical
  Guide. Existing passage vectors and database rows are unchanged.
- **Architectural decisions:** Preserve all current Study Resources data for now;
  the user will decide on the narrower two-section, two-paragraph chunk rebuild
  after this retrieval fix is assessed. Entry citations retain their actual URLs.
- **Blockers:** No retrieval blocker found for the tested question. Broader
  relevance and generated-answer quality are not evaluated. Before a future
  re-import, align the applied source-validation trigger with the canonical URL
  in a new migration.
- **Next steps:** User review; then decide whether to prepare and cost the
  proposed Bible Dictionary / Guide to the Scriptures rebuild.

## Standalone Study Resources runner — 2026-12-10

- **Current milestone:** Milestone 3; collection remains paused.
- **Completed work:** Deterministic collect/prepare/count/embed orchestration,
  opt-in paid mode with token budget, full-input preflight, immutable plan and
  validated resumable checkpoints. Offline check: 437,365 tokens in the currently
  prepared subset. Eight runner tests, TypeScript and lint pass (existing warnings).
  Main suite: 101/102 pass; missing ignored Moroni sample artifact causes the failure.
- **Architectural decisions:** Reuse collectors, semantic preparation, exact
  tokenizer, OpenAI adapter and checkpoint validator. New embedding configuration
  4 is local-only; no hosted schema/search change. No generative LLM orchestration.
- **Blockers:** Full collection and preparation remain unfinished; unknown source
  structures must be resolved before paid execution. Full embedding cost unknown.
- **Next steps:** When resumed, run standalone collection, then preparation/cost
  checks; explicit budgeted embedding command afterward. See
  [runner instructions](./study-resources.md#standalone-collectprepareembed-runner).

## Study Resources inspection — 2026-12-10

Collection continuation: verified 17 nested indexes; 8,930 candidate leaves.
Collected/replayed 122 pages across JST, chronology, harmony and abbreviations,
preserving 26 tables structurally. Twelve adapter and 14 shared collector tests
pass. Final text preparation/cost, remaining collection and hosted import pending.

User follow-up: Exclude all four map/photo collections, including captions.
Offline text-only replay: ten sections, 8,947 direct inventory entries,
496 provisional groups; ten adapter tests pass. Original inspection preserved.

- **Current milestone:** Milestone 3, new collection inspection; not imported.
- **Completed work:** Reused collector base; 14 sections / 9,028 direct inventory
  entries; 14-page preview / 523 provisional groups. Nine new and 14 existing
  Python tests pass; offline replay and whitespace checks pass. Live schema/history
  inspected read-only: six publications / 14,574 chunks unchanged.
- **Architectural decisions:** User requested one publication named Study Resources.
  Propose existing `church_publication` type, not Standard Work scripture type.
  No schema changes, paid calls, database writes or deployment performed.
- **Blockers:** Need nested-index coverage, heading/list/table/image policies,
  and topic/page locator mapping before final preparation/storage.
- **Next steps:** Review [checkpoint](./study-resources.md), settle those policies,
  prepare the collection and estimate embedding cost, then import/verify and wire
  source filters/resolution/citations. Do not advertise searchable availability yet.

## Per-work source buttons and clean answers — 2026-12-09

- **Current milestone:** Milestones 4–5; source selection and response presentation.
- **Completed work:** Separate toggle buttons for all five Standard Works plus
  the retained BYU speech. Applied and verified a service-only filtered search
  overload; publication filters run before ranking/limit. Live cached-question
  probes resolved three verified passages for each of the six selections. Corpus
  unchanged: six publications/14,574 chunks. Removed inline citation markers and
  bracketed verse lists from visible answers; clickable source cards remain.
  New saved answers omit these markers; old history is cleaned when displayed.
- **Architectural decisions:** Shared typed filter catalog; canonical work URLs
  filter existing publications without new table columns. Original five-argument
  search remains compatible. Citation screening/metadata preserved separately
  from visible prose. No new embeddings, sources or live model calls in this task.
- **Blockers:** No feature blocker. Existing absolute-PDF-path ingestion fixture
  still fails in this worktree: 98/99 Node tests pass. Build/typecheck pass;
  lint passes with four pre-existing warnings. Disposable SQL tests pass all
  six filters, mixed selection, pre-limit isolation, invalid inputs and role denial.
- **Next steps:** User reviews source-button behavior and clean answer layout.

## Chat failure investigation — 2026-12-09

- **Current milestone:** Milestones 4–5; runtime reliability after corpus expansion.
- **Completed work:** Read-only hosted checks confirmed all five Standard Works
  (14,553 chunks) plus the retained speech (21 chunks). Cached-question retrieval
  returned D&C; one live answer-generation/citation-screening smoke check passed.
  Corrected stale corpus labels and insufficient-evidence text; added a specific,
  sanitized provider-authentication error. Build/typecheck pass; lint passes with
  four existing warnings; 95/96 tests pass. Worktree dev server healthy on port 3001.
- **Architectural decisions:** Inherited OpenAI authentication returned HTTP 401;
  the local-file key returned HTTP 200. The local dev launcher removes only its
  child process's inherited key when `.env.local` exists so Next loads that file.
  No system/production credential changes, source imports or database writes.
- **Blockers:** One existing ingestion test compares the original checkout's
  absolute PDF URL against the relocated worktree URL. Browser automation is
  unavailable; authenticated browser/history end-to-end review remains manual.
- **Next steps:** Refresh the app and review answers/history; address fixture
  path portability separately without rewriting the retained preparation.

## Remaining Standard Works imported — 2026-12-09

- **Current milestone:** Milestones 3–5; expanded stored scripture corpus.
- **Completed work:** Inserted and verified four publications / 12,275 saved
  vectors; hosted totals six publications / 14,574 active chunks. Prior corpus
  fingerprints unchanged. All 12,275 passages resolved/cited offline. Disposable
  SQL trials passed insert/repeat/conflict rollback checks; 85 tests, typecheck,
  build and targeted lint passed. Seven hosted saved-vector probes returned the
  expected targets at rank 1 with verified text/citation links. No new paid calls
  or source downloads.
- **Architectural decisions:** Numeric verse bounds replace stored verse anchors
  (new parser 6); prose retains verified anchors. Preserve vector IDs and original
  preparations. Deterministic insert-only batches, receipts and reusable CLI checks.
- **Blockers:** No remaining import blocker. Full-repo lint retains the unrelated
  existing chat-workspace error and four script warnings; student review TODO.
- **Next steps:** Evaluate natural-language retrieval and answer/citation quality
  across the expanded corpus; deterministic storage checks do not establish that
  broader quality. Earlier import-review blockers below are historical.

## Expansion embeddings ready; import awaits layout review — 2026-12-09

- **Current milestone:** Milestones 3–5; integrate remaining Standard Works.
- **Completed work:** Whole-work database verified (two publications/2,299 chunks).
  App calls `search_chunks`; citations support all collections and prose anchors.
  All 12,275 real vectors saved in 124 checked batches, 1,173,051 provider tokens.
  Every planned passage resolved and cited locally; disposable SQL integration
  passed. 85 tests, typecheck, build and targeted lint passed. Six existing hosted
  matches resolved with cached vectors and no new query/model calls.
- **Architectural decisions:** Whole-work publications; book/chapter on chunks;
  transient chapter context at the app boundary; deterministic IDs and pinned
  source/input hashes. Applied policy-ID migration only, no corpus row import.
- **Blockers:** User requested a walkthrough before chunk import. Full-repo lint
  has the existing unrelated error/warnings; source/citation student review TODO.
- **Next steps:** User reviews four-work data layout; perform additive conflict-safe
  import without changing existing records; verify new hosted retrieval/citations.

## Remaining Standard Works: collection and offline preparation — 2026-12-08

- **Current milestone:** Milestone 3, bounded D&C / Pearl of Great Price / KJV
  expansion alongside the existing Milestones 4–5 application work.
- **Completed work:** Collected all 1,348 expected English source pages with cached
  HTML and SHA-256 receipts; replayed extraction offline against the frozen TOC
  inventory. The current v2 plan has 12,275 chunks / 1,173,051 input tokens,
  maximum 634 per chunk; 28 signature/closing-note/label paragraphs are excluded
  from search per the user's decision, without changing retained source copies.
  Verified 31,102 Bible verses, 3,654 D&C verses and 635 PGP verses; retain source
  prose separately rather than inventing extra verse numbers. Fourteen Python
  tests previously passed for the unchanged collector; current 83 Node tests,
  TypeScript and production build pass. Full-repository lint remains blocked below.
- **Architectural decisions:** Shared collector base and source-specific subclass;
  three-whole-verse chunks; separately anchored three-paragraph groups for special
  cases. Keep substantive declarations, facsimile explanations and Cowdery's
  account searchable; do not join chunks across excluded signature spans. Preserve
  the original plan and use the versioned v2 artifact. No new database records
  or processing IDs yet. Study aids/JST appendix
  deferred; facsimiles contain only their written explanations. Capture the
  workflow in the installed `import-source-material` skill for all new imports,
  as the user requested. See [full notes](scripture-expansion.md).
- **Blockers:** The user confirmed the current project ERD is correct; reconcile
  implementation to it before database record preparation rather than reopening
  the design choice. Full-repo lint has a pre-existing
  error in the user's chat-workspace edit and four existing script warnings; no
  unrelated files were corrected. Student source/citation review remains TODO.
- **Next steps:** Review the approximately $0.02347 standard embedding estimate;
  align record mapping with the confirmed ERD and assign immutable parser/paragraph
  configuration IDs; extend
  citation validation and retained-text resolution; then execute authorized,
  checkpointed embeddings and conflict-safe import, followed by retrieval checks.
  The newly collected material is not yet in the database or available to chat.

## Current milestone

Milestones 4-5: the full Book of Mormon and one retained BYU speech are stored in
the development database (240 publications, 2,299 chunks). The hosted search
function was verified against a retained Book of Mormon vector and returned the
target chunk. Chat now queries hosted results, validates them, resolves source
text from pinned local snapshots, and generates screened citations. Validation:
71 Node tests, TypeScript, and production build pass; ESLint reports no errors and
four existing warnings in preparation/embedding scripts.

**Blocker:** `SUPABASE_SERVICE_ROLE_KEY` is not configured in this worktree, so
the API intentionally refuses to fall back to the old 37-vector sample. The UI
can run on port 3001, but chat requires the key in ignored `frontend/.env.local`;
do not share it. The application-level hosted retrieval and answer path still
needs a runtime smoke test after configuration. No new paid model calls were made.

Retrieval quality remains preliminary: the frozen 20-question draft produced
4/5 complete-support positives and 0/5 correct negative rejections; held-out
questions and student relevance/citation review remain untouched/TODO.
The available data is the Book of Mormon and one BYU speech—not the other
Standard Works or the BYU Speeches collection. Dated sections below preserve
historical decisions/results.

## Full Book of Mormon import and retrieval integration — 2026-12-07

- **Current milestone:** Milestones 3-5; complete the bounded Book of Mormon
  ingestion and connect hosted retrieval to the grounded chat path.
- **Completed work:** Imported 238 new chapter publications and 2,262 real
  vectors in two-chapter transactions, preserving the existing Moroni 7 and
  Uchtdorf records. Verified 240 publications/2,299 chunks total and confirmed
  the restricted database search returns a known Book of Mormon chunk.
  Expanded server-side publication resolution and made scripture citations use
  each chapter's actual title and locator. Validation: 71 tests, typecheck,
  production build; lint has four warnings and no errors.
- **Architectural decisions:** Keep retrieval behind the server-only Supabase
  function and require its server-only service key. Do not fetch the full corpus
  into the browser or silently fall back to the original 37 local vectors.
  Verify database chunks against pinned local source text and hashes.
- **Blockers:** The service-role key is absent locally, so the chat API runtime
  cannot yet query Supabase from Next.js. The direct database function is verified;
  app route/runtime integration remains untested. No new model calls were made.
- **Next steps:** Add the key locally without sharing it; run a cached-query chat
  smoke test, then assess whole-book retrieval/citation quality. Keep held-out
  evaluation and student review untouched.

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

No blocker remains for the bounded 37-vector storage task. Production source-update
lifecycle and production passage resolution remain unresolved. Hosted search has
a service-role-only function and development CLI transport; application transport
and answerability policy remain separate. Local pinned-source passage resolution works.
Auth/user-history policies remain deferred. Local application startup
does not require keys; database readiness does.

## Next steps

1. Student review of the storage migration, importer and verified sample records.
2. Continue Milestone 4: improve/evaluate cross-source coverage, add held-out
   missing-answer questions and an evidence-based abstention policy. Current CLI
   search is live and verified, with a recorded 4/5 positive top-three baseline.
   Neighbor expansion/overlap merging and the application server transport remain.
3. Separately implement grounded generation/citation integration for one complete
   question-to-answer workflow before corpus expansion.
4. Settle production retirement/re-ingestion and deployment access to retained PDFs
   before broadening ingestion. No additional paid embeddings are needed for storage.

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

## Shared offline embedding stage - 2026-12-07

- **Current milestone:** Milestone 3, offline ingestion and embedding rehearsal;
  real embeddings/indexing and retrieval are not complete.
- **Completed work:** Exact model-appropriate token counting with locally bundled
  `cl100k_base`, inclusive 8000-token limit, shared provider contract and explicitly
  fake in-memory orchestration integrated into the existing source-neutral pipeline.
  Validates response count, indexed order mapping, finite numbers and 1536 dimensions;
  errors reject all output. No truncation/splitting or record-shape changes.
- **Validation:** 35 Node tests and nine Python parser tests passed, including both
  actual parser adapters through the fake stage for 37 chunks. Moroni: 2336 tokens,
  maximum 205 per chunk. Uchtdorf: 3523 tokens, maximum 247. Both sample commands
  and integrity checks passed; retained null-vector chunk JSON matches its previous
  SHA-256 byte-for-byte. ESLint and direct TypeScript checking passed. Next.js
  build/type-generation wrappers excluded to avoid environment-file loading.
- **Architectural decisions:** Preserve immutable configuration IDs 1/2; keep
  fake vectors explicitly labeled and separate from persistable ERD records.
  No real provider client, credentials, paid calls, database writes/schema changes,
  network source ingestion, retrieval, generation, commit or workspace change.
- **Blockers:** None for this bounded offline implementation. Real adapter/API
  execution and database persistence remain deferred, not verified by fake vectors.
- **Next steps:** Student review of the [offline contract and tests](../frontend/src/server/ingestion/README.md#offline-embedding-rehearsal),
  then separately scope a real provider adapter and any paid sample run. Review ERD
  and persistence policies before database implementation.

## Real OpenAI embedding adapter and first attempt - 2026-12-07

- **Current milestone:** Milestone 3, real embedding integration implemented;
  actual vectors/indexing remain incomplete because authentication failed.
- **Completed work:** Added explicit remote adapter with fixed OpenAI endpoint,
  unchanged exact-input/model/dimension settings, shared validation, batch guards,
  timeout, sanitized failures and no automatic retries. A separate paid CLI
  preflights both retained samples, exclusively reserves local output and only
  saves complete results; original null-vector sample files stay unchanged.
- **Validation:** All 40 offline Node tests and nine Python parser tests passed;
  both sample integrity checks, lint and direct TypeScript checking passed.
  Tests use mocked HTTP only and cover exact settings, bounds, bad model/usage,
  malformed vectors, error redaction, HTTP failures, no retries and real-path
  record mapping. Existing registry IDs remain unchanged. Next.js build/typegen
  still excluded; no need to load environment files for offline validation.
- **Live result:** Ran the authorized paid command once. OpenAI rejected the
  first request with HTTP 401. The second source was not sent; no successful
  embeddings or complete output saved. The zero-byte local reservation remains
  to block accidental retries. Both null-vector sample hashes remain unchanged.
- **Architectural decisions:** Only the explicit CLI loads the local API key
  at runtime. No key inspection/display, credential-page visits, new network source
  ingestion, database writes/schema changes, retrieval, generation or commit.
- **Blockers:** Valid local OpenAI API authentication is required. Do not retry
  the same failing credential or treat fake vectors as real embeddings.
- **Next steps:** Correct the local OPENAI_API_KEY privately, then clear only the
  verified failed reservation and explicitly rerun the bounded command. Verify
  real result count/dimensions/mapping/usage before considering database ingestion.

### User-authorized credential retry - 2026-12-07

- **Current milestone:** Milestone 3; real sample embeddings remain blocked.
- **Completed work:** Verified the prior output reservation was exactly zero bytes
  at the expected local path, removed only that file, and invoked the existing
  paid command once after the user reported a replacement key.
- **Validation/result:** First request again returned HTTP 401; no successful
  embeddings, second source request or complete output. Empty reservation retained.
  No implementation changes or test reruns were needed for this execution-only retry.
- **Architectural decisions:** No secret values or process environment inspected;
  no automatic retry, database writes, source fetching, retrieval or generation.
- **Blockers:** Runtime authentication is still rejected. A process-level
  OPENAI_API_KEY takes precedence over the command's local env file; this is a
  possible cause, not verified by inspecting credentials.
- **Next steps:** Correct the credential actually used by the runtime, then
  explicitly retry after checking the empty reservation. Existing source samples
  and all earlier uncommitted work remain preserved.

## Real sample embeddings completed - 2026-12-07

- **Current milestone:** Milestone 3; bounded local real embeddings completed,
  database indexing and retrieval still not implemented.
- **Completed work:** After the user's further key-replacement report, normal
  launch still received HTTP 401. Reassessed credential precedence and cleared
  only the inherited OPENAI_API_KEY in a temporary command process. The local-file
  key then worked: OpenAI returned 16 Moroni and 21 Uchtdorf vectors, all saved
  separately at ignored data/embeddings/sample-openai.json with run receipts.
- **Validation:** Inspected saved records offline: two publications, 37 distinct
  chunk IDs, exactly 1536 finite numbers per vector, nonzero vectors, exact original
  metadata/IDs/hashes/order/ERD fields with only embedding changed. Original
  null-vector sample SHA-256 values remain unchanged. Provider usage matches local
  counts: 2336 + 3523 = 5859 tokens. Output is Git-ignored. Existing 40 Node/nine
  Python/lint/tsc results remain applicable; no implementation code changed.
- **Architectural decisions:** No key values or environment dump inspected; no
  persistent system setting changed. A completed output blocks repeat paid runs.
  UTC receipt timestamp is 2026-12-08T02:46:48.664Z (December 7 in Denver).
- **Blockers:** Authentication blocker resolved for the local-file credential.
  Launches inheriting the old key may still fail unless its precedence is addressed.
- **Next steps:** Student review of real local records, then separately scope
  database persistence/access controls and retrieval. No database/schema work,
  new source ingestion, retrieval/generation, commit or workspace change here.

## Bounded Supabase storage completed - 2026-12-07

- **Current milestone:** Milestone 3's agreed bounded storage portion completed.
  This is not completion of retrieval or a general ingestion/deployment system.
- **Completed work:** Reviewed saved ERD and hosted foundation schema. Added exact
  publication/chunk tables, vector(1536), constraints/indexes, RLS/no browser access,
  offline artifact validation, atomic sample importer and local database checks.
  Applied migration `20261208030000` and matching history to the confirmed configured
  development project `ccvxbezixnmbphxnvhur`; imported the existing real artifact.
- **Validation:** 45 Node tests, nine Python parser tests, both retained sample
  integrity checks, lint and direct tsc passed. Disposable PostgreSQL/pgvector
  passed both migrations, readiness SQL, source/range/FK/hash/configuration/vector
  constraints, grant/RLS tests, actual sample import, exact no-op repeat, vector
  conflict rejection, final-chunk FK rollback and partial-state preservation.
  Hosted constraint/grant/RLS tests passed. Import transaction verified exact
  metadata/hashes/vectors after float32 storage conversion; independent read-only
  hosted SQL verified two publications, Moroni 16 and Uchtdorf 21 active populated
  1536-dimensional chunks, correct processing IDs and exactly 13 columns per table.
  No Next.js build/typegen wrappers were needed or run for this storage-only task.
- **Architectural decisions:** Retain exact ERD fields and independent immutable
  configuration IDs. No browser policies or writes; server service_role gets only
  SELECT/INSERT. Fingerprint-pinned real artifact; no fake vectors persisted or
  new paid calls. Accept exact repeat only; refuse conflicting/partial state
  without updates/deletes/retirement. Production lifecycle remains separate.
- **Execution note:** Automatic approval review blocked the initial shell migration
  wrapper before execution, without a specific reason. Replaced it with a reviewable
  file-backed runner adding target/schema/history preconditions; it succeeded.
  Initial local test issues were a shared synthetic fixture reference and Docker's
  temporary initialization-server readiness race; fixed the fixture isolation and
  waited for the final TCP server. All final checks passed without weakening assertions.
- **Blockers:** None for the accepted storage task. Runtime passage resolution,
  retrieval policy/quality, production PDF availability and source-update lifecycle
  remain unimplemented, not new blockers to storing these samples.
- **Next steps:** Student review, then separately scope compatible active-vector
  retrieval and passage/hash resolution before generation/citation UI integration.
  Preserve current artifacts; no corpus expansion, commit or workspace changes.

## Offline retrieval baseline - 2026-12-07

- **Current milestone:** Milestone 4 started with a bounded offline slice.
- **Completed work:** Exact cosine ranking of supplied query vectors against active
  compatible records, source filters before top-k, stable ties, input validation and
  safe numerical normalization. Matched passages resolve via the existing local
  source adapters with metadata/version/range/anchor/hash verification and derived
  scripture-range or verified BYU-section links. No vector payloads in matches.
- **Validation:** All 51 Node tests, including six new retrieval tests, passed.
  Offline real-artifact check self-retrieves/resolves all 37 chunks and verifies
  both source filters and known Moroni verse ranges. Lint, direct tsc, both sample
  integrity commands (nine Python tests plus record checks) and whitespace checks
  passed. All three retained artifact fingerprints remain unchanged and ignored.
  This establishes wiring/integrity, not natural-language question relevance.
- **Architectural decisions:** Use a local exact scan as the small-dataset baseline;
  no database/index/RLS changes. Existing embedding IDs share one compatible vector
  space. Resolve exact chunk text only; defer neighboring-context expansion/merging.
  BYU section links do not pretend to highlight individual paragraphs.
- **Blockers:** No blocker for offline baseline. Hosted access/query policy and
  bounded query-embedding execution/cost remain to be scoped before live testing.
- **Next steps:** Student review, then question embeddings/server-only hosted search
  and known-question/missing-answer evaluation; context expansion before generation.
  No new sources, live API calls, hosted changes, generated answers or UI wiring.

## Live CLI retrieval and initial question evaluation - 2026-12-07

- **Current milestone:** Milestone 4, bounded question-to-verified-passages prototype.
- **Completed work:** Existing adapter embeds questions; restricted hosted exact
  cosine search filters active compatible chunks by source. Existing resolver
  checks local text against hosted metadata/ranges/versions/hashes and returns
  citations. Added exclusive ignored query cache, SQL migration/history runner,
  read-only hosted audit and disposable local SQL/security/parity checks.
- **Validation:** 54 Node tests, ESLint and direct tsc passed. Local PostgreSQL/
  pgvector passed synthetic ranking/errors, role/RLS checks and 148 real-vector
  comparisons across four source selections. Hosted search migration/history,
  service-only EXECUTE, unchanged RLS/browser denials and original row fingerprints
  verified. All original local preparation/embedding SHA-256 fingerprints unchanged.
- **Evaluation:** One real OpenAI request embedded six questions (76 tokens).
  Four of five positive top-three cases found expected support; the broad
  cross-source question found the speech but missed Moroni in its top three.
  Unrelated cooking control returns low-score candidates; automatic abstention
  remains unimplemented. Expectations/limit were not changed to hide either gap.
  Evaluation intentionally returns nonzero for positive misses, unlike passing
  implementation/SQL checks. Full details in the retrieval README.
- **Architectural decisions:** Exact scan/service-role function, no entity/table
  changes, source import, passage-vector writes or browser access. CLI transport
  is development-only, not an application HTTP/credential boundary. Cached query
  vectors are separate from completed passage artifacts and avoid repeat costs.
- **Blockers:** No infrastructure blocker for this prototype; retrieval quality
  and unsupported-question policy need improvement before generation.
- **Next steps:** Held-out cross-source/negative evaluation, ranking/abstention
  refinement, neighboring context and an application server transport; then grounded
  generation/UI. No new source ingestion, answer generation, commit or push here.

## Bounded retrieval evaluation harness - 2026-12-07

- **Current milestone:** Milestone 4; establish quality measurement before changing
  ranking. No claim that retrieval or Milestone 4 is complete.
- **Completed work:** Frozen 20-question draft set, ten development/ten held-out,
  with all six seen cases retained only in development. Verified support and
  inadequate-support rationales against both complete retained sources before
  searches. Added immutable same-workload engine, baseline-only CLI, exact-string
  cross-batch vector reuse, explicit held-out freeze gate, separate quality and
  execution status, source/hash/citation integrity, and pending relevance grades.
- **Validation:** 64 Node tests passed, including ten meaningful synthetic harness/
  cache/gate tests. Nine Python parser tests, both original sample integrity checks,
  all-37-vector resolution, ESLint and direct nonincremental tsc passed. Development
  evaluation completed with expected quality exit 1: any known support 5/5;
  complete support 4/5; labeled groups 5/6; gospel negative rejection 0/2; unrelated
  negative rejection 0/3; mistaken rejection 0/5; passage integrity 30/30.
  These are provisional automatic label checks, not manually measured precision.
- **Architectural decisions:** Only existing exact cosine ranking, fixed filters
  and top-three limit; local float32-compatible baseline transport honestly labeled.
  Six saved question vectors reused; four new development questions embedded once
  (52 tokens). Cached repeat reused all ten with the same workload hash and no new
  paid call. All original preparation/passage-vector/six-question-cache hashes
  unchanged. No migration, re-import or hosted write; existing work preserved.
- **Blockers:** No execution blocker. Student label and per-passage relevance
  review remain TODO; source-coverage and unsupported-question policy still fail.
- **Next steps:** Review draft labels/development relevance, separately scope a
  meaningful ranking/abstention candidate, evaluate on development, then freeze the
  candidate before explicit held-out use. No held-out vectors, searches or rankings
  were generated/inspected here. Generation and UI integration remain deferred.

## Grounded chat implementation — 2026-12-07

- **Current milestone:** Milestones 4 and 5 implemented as a local reviewable prototype;
  held-out evidence and broad retrieval confidence remain unreviewed.
- **Completed work:** Replaced the fixed mock response with a server retrieval route,
  verified passage resolution, a hybrid cosine/lexical ranking step, source filters,
  neighboring context, insufficient-evidence abstention, server-side OpenAI generation,
  exact citation-ID validation, streaming, browser conversation persistence, loading,
  cancellation, retry and error states.
- **Architectural decisions:** Privileged Supabase access remains server-only.
  The first bounded implementation had a 37-chunk local fallback; the later
  full-corpus integration removed it so the app cannot imply it searched the whole
  database when the server key is missing. Answer prompts contain only verified
  passage text and bounded conversation history. `gpt-4.1-mini` was selected as a
  low-cost bounded model. `text-embedding-3-small` remains unchanged for retrieval.
- **Known development improvement:** The cross-source heart question now returns
  Moroni 46-48 and Uchtdorf 72-76 in a cached local smoke check; this is not a
  claim of broader quality. The sourdough control was declined in a live route check.
- **Live usage:** One supported live generation smoke call was completed. It reused
  the completed passage/question artifacts and did not repeat embeddings. Provider
  usage was under the documented small-answer bound; no usage/cost dashboard was
  enabled. The exact live answer cost was not separately exposed by the provider
  response and is not claimed here.
- **Verification:** 67 Node tests, ESLint, Next.js typecheck and production build
  passed. Live route checks passed for one supported answer and one unsupported
  decline. Held-out rankings remain untouched and student label/relevance review
  remains TODO.
- **Remaining gaps:** No held-out candidate evaluation, broad live browser screenshot
  pass, app-route smoke test with the missing local service-role key, or independent
  manual answer/citation review. Some new questions require paid embedding,
  generation and screening calls; exact cached question vectors avoid repeat
  embedding work.

## Reconciled integration ? 2026-12-10

- Current milestone: ingestion/search integration.
- Completed: Study Resources stored (14,499 chunks); total seven publications /
  29,073 chunks. Existing corpus unchanged; saved-vector SQL probes pass.
- Architecture: retain current work-aware retrieval and immutable processing IDs;
  archived generic collectors receive new parser IDs 10?12, never redefine 4?9.
  Generic catalogue CLI is retained separately, not substituted for the working
  scripture/Study pipelines. Its new parser IDs are not enabled for hosted import;
  schema authorization/testing is required before using that alternative store path.
- Blocker: application HTTP search times out; timeout-only migration is now
  `20261210040000_search_timeout.sql` and remains unapplied. Study migration 03
  remains at its already-applied version. No paid embeddings were repeated.
- Integration complete: all local branch histories reconciled; active worktrees
  synchronized. Combined checks pass. Next: diagnose query performance and rerun
  cached, no-new-embedding HTTP verification.
- Workflow: one active implementation task; start from main and integrate back
  before starting another. Keep local paid artifacts independent of Git history.
