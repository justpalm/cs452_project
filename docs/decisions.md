# Architecture decisions

## Imported: remaining Standard Works (2026-12-09)

Following user approval, the additive script imported four whole-work publications
and 12,275 saved real vectors. Hosted totals are six publications / 14,574 active
chunks. Exact prior-corpus fingerprints were preserved. Numbered verses store
null anchors under new parser ID 6; paragraph anchors remain unchanged. Stable
chunk IDs, hashes and embedding inputs were retained, so no re-embedding occurred.
The repeat-safe CLI validates checkpoints offline, then performs typed insert-only
transactions with conflict rejection and receipts; no retirement-capable RPC is
used. The requested data-layout review has been completed, not left as a blocker.

## Verified: whole-work database and expansion readiness (2026-12-09)

The user confirmed the live database's whole-work design is authoritative.
PUBLICATIONS has work metadata only; CONTENT_CHUNKS stores `book` and `chapter`.
Collection comes from the canonical work URL. The prior 239 BoM chapter rows
were already consolidated by applied migration `20261209010000`; current hosted
baseline is two publications / 2,299 chunks, not 240 publications. The exact
already-applied migration is recorded locally; do not repeat its data changes.

Application retrieval now calls `search_chunks`. `adaptWorkMatches` validates the
current row shape and attaches hash-pinned chapter context only in memory, keeping
legacy sample fixtures independently testable without restoring removed database
columns. Normal verse citations support all five scripture collections. Registered
paragraph passages use actual anchors and paragraph labels, not invented verses.
Facsimiles have chunk book `abr-fac`, chapter 1–3, preventing collision with Abraham
1–3; the source URLs remain the real `pgp/abr/fac-N` pages.

New immutable parser IDs 4/5, paragraph chunker 3 and embedding configuration 3
are registered. The additional configuration uses the same model/vector space;
the reviewed SQL migration expands accepted policy IDs and keeps search
server-only. It was tested locally and applied without importing corpus rows.

The user authorized real embeddings but requested a data-layout walkthrough
**before chunk import**. All 12,275 vectors are now checkpointed under ignored
`data/embeddings/standard-works-v2/` with exact input hashes, IDs and provider
receipts (1,173,051 tokens). Repeat checks reuse completed vectors. The proposed
four-work / 12,275-chunk record artifact is separate from sources and vectors;
no hosted publication/chunk import has occurred. Wait for the user's layout
review before inserting those records. See the expansion notes for verification.

## Accepted: bounded remaining-scripture preparation (2026-12-08)

The user authorized collecting D&C (including Official Declarations), the Pearl
of Great Price and the complete English KJV Bible. Keep only published written
facsimile explanations, not images or generated interpretations. Study aids and
the JST appendix are deferred future work; Joseph Smith—Matthew remains included.

The [expansion workflow](scripture-expansion.md) implements a shared abstract
collector with a bounded Church scripture subclass, a frozen 1,348-page inventory,
hash-checked retained HTML and offline chunk/token preparation. Preserve linked
scripture words while removing superscript markers. Normal verses reuse the
existing three-whole-verse chunker. Declarations, facsimile explanations and
supplemental source prose retain actual HTML anchors in separate paragraph
streams, grouped in threes without crossing sections or merging into verse groups.
After reviewing examples, the user accepted excluding signatures, historical
closing notes and publication labels from embeddings/search while retaining the
original sources. The v2 offline plan implements anchor-specific exclusions,
preserves substantive declarations/facsimile explanations/Cowdery prose and does
not join across excluded spans. The original plan remains historical provenance,
not the current embedding input. Use the same filtered ordinal/anchor mapping
when implementing passage resolution.
Paragraph production registry IDs and persistable record mapping remain pending.

The current artifact is deliberately an offline plan, not new database entities.
The newer user-supplied ERD export moves book/chapter fields compared with the
implemented schema. The user confirmed that the ERD currently in the project is
correct; the design choice is settled. Align implementation with that design in
the database stage without asking the user to choose an ERD again.
No schema changes, paid calls, live retrieval changes or database imports occurred.
The user requested the reusable skill now for all new material imports.
`import-source-material` is installed in their Codex skills directory and required
by repository instructions. It covers the complete workflow while distinguishing
verified collection/preparation from still-unexecuted persistence/retrieval for
this expansion. Keep improving it as imports exercise more source types.

## Implemented: local grounded chat workflow (2026-12-07)

Use one Next.js route as the thin application transport for retrieval and
generation. The server queries the complete current development corpus (the full
Book of Mormon and one retained BYU speech) through the restricted Supabase
function. It validates returned rows, resolves publication IDs only against
hash-pinned local source text, recomputes exact chunk hashes, adds at most one
neighboring whole unit for context, and ranks candidates using cosine and lexical
evidence plus source coverage for a two-source query. It does not claim cosine
scores are probabilities or broad answer accuracy. Exact cached question vectors
are reused; genuinely new questions use the existing `text-embedding-3-small`
adapter.

Generation uses server-only OpenAI `gpt-4.1-mini`, bounded history, bounded output,
and verified passage text. Prompts separate evidence from instructions and accept
only exact chunk IDs present in retrieved passages. Browser history is
`localStorage` state; it is validated server-side and never becomes authoritative
source evidence. Unsupported low-evidence requests are declined without generation.

The hosted Supabase search RPC is required for full-corpus chat and uses the
server-only `SUPABASE_SERVICE_ROLE_KEY`, never a `NEXT_PUBLIC_*` variable. There is
no silent 37-row fallback; when the key is missing the API returns a configuration
error instead of implying it searched the full database. Browser code receives
only screened citation metadata and never connects directly to the corpus tables.

## Implemented: full Book of Mormon storage and retrieval integration (2026-12-07)

The configured development database now has 239 Book of Mormon chapter
publications and 2,278 scripture chunks (including the preserved original Moroni 7),
plus the retained 21-chunk Uchtdorf speech: 240 publications and 2,299 chunks
total. The 2,262 new chunks use the previously generated vectors. Import resumed
at the last confirmed publication in two-chapter transactions; the final totals
and a full-corpus RPC search returning the target Book of Mormon chunk were
verified.

The RPC had already searched every active compatible row; the original app
restricted results by validating against only 37 local vectors and only knew how
to resolve two retained publications. The application now validates the hosted
row shape and selected source types, maps all 239 chapter IDs to the pinned
official scripture snapshot, and keeps Moroni 7 on its original PDF parser.
End-to-end chat smoke testing remains blocked until the server-only service key is
configured locally. No new embeddings, model calls, database schema changes, or
browser-role database access were performed here.

## Implemented: frozen bounded evaluation before ranking changes (2026-12-07)

The user authorized a small labeled harness, not a ranking or abstention change.
[Draft set](../frontend/src/server/retrieval/evaluation-set.mjs) version
`bounded-v1-draft` contains 20 questions (10 answerable / 5 inadequately supported
gospel questions / 5 unrelated), with ten development and ten held-out. All six
previously searched cases remain development-only with original questions,
filters and strict support expectations unchanged. Reviewed the complete retained
48 verses and 78 paragraphs before new searches; locator/rationale labels contain
no transcript excerpts. Draft labels and relevance review remain student TODO,
not independent certification of answerability.

Freeze the full set by hash before results. Evaluate support groups (any valid
alternative within a group, all groups for full coverage), separately from finding
any known useful support. Sparse support labels cannot establish precision or
exhaustive passage recall: per-passage manual relevance grades remain null/TODO.
Preserve strict both-source legacy coverage without calling a partial hit useless.
Explicit abstention decisions measure negative handling and mistaken rejection;
the unchanged baseline never abstains, so its negative cases honestly fail.
Integrity failures stop execution rather than being hidden as low quality.

The injected engine supplies approaches identical frozen question/vector/filter/K
inputs and a workload hash; compare only identical workload hashes. Only the exact
cosine baseline is implemented. Additional same-score candidate sorting is not an
improvement. Local runs use pgvector float32-compatible vectors and are labeled
local; optional hosted runs remain read-only with existing local parity checks.
New immutable reports remain ignored and include implementation identity and
provenance, no passage text/vectors. Exit 0: completed quality pass; 1: completed
quality fail; 2: execution failure/not scored. All draft-label scores provisional.

Query caching indexes exact strings across existing batches, not only a new batch
fingerprint. Six old vectors reused; one request embedded four new DEVELOPMENT
questions (52 tokens). A cached repeat reused all ten with identical workload hash
and no provider calls. Exclusive reservations and pre-spend cache validation stop
failed/incomplete states without automatic retry/overwrite. Original preparation,
passage-embedding artifact and six-question cache remain byte-identical.

Development baseline: 5/5 any listed support, 4/5 complete support, 5/6 required
support groups, 0/2 gospel and 0/3 unrelated correct rejections, 0/5 false
rejections, 30/30 exact passage/hash/citation-construction checks. Known cross-source
miss persists. No held-out embeddings/searches/results were generated or inspected.
Held-out requires explicit split selection and acknowledgement of a frozen
candidate implementation hash; it must remain untouched while developing/tuning.
Review labels/usefulness, then scope a meaningful ranking/rejection candidate;
freeze it before held-out use. No new source, passage embedding, database/schema
write, answer generation, UI integration, staging, commit or push.

Commands, metric definitions and limits:
[retrieval evaluation notes](../frontend/src/server/retrieval/README.md#frozen-bounded-evaluation-harness-2026-12-07).

## Implemented: bounded live question retrieval (2026-12-07)

The user authorized the proposed CLI question-embedding, restricted hosted search
and evaluation workflow, asking the agent to handle details. This supersedes the
offline baseline's exclusions for this bounded step only. Preserve the same two
publications/37 passage embeddings; no new sources, re-import, answer generation
or UI wiring. One live batch embedded six predetermined questions (76 tokens);
future checks reuse its separate ignored fingerprint-keyed query cache.

The [new search migration](../database/migrations/20261208050000_sample_search.sql)
adds only a STABLE SECURITY INVOKER function with empty search_path, explicitly
qualified names, service_role EXECUTE, and no browser privilege/policy expansion.
Use exact cosine scan for 37 rows, typed validated vector/configuration/source/
limit/cutoff parameters, active/non-null compatibility filters and stable ID ties.
No vector index or table fields are needed. Registry IDs 1/2 are the explicitly
compatible set; new model IDs require reviewed SQL changes. Applied after local
SQL/security/parity tests; exact SQL/history recorded in the same transaction.

CLI uses the existing private Supabase administrative transport but switches to
service_role inside READ ONLY search transactions. No admin credentials are added
to browser or HTTP code. Treat this as a development transport, not a production
application client. Validate/serialize numeric vectors and closed enums; never
interpolate question text or arbitrary user SQL. Temporary SQL files are removed,
errors sanitized, no retry. Hosted ranks/metadata must match the retained corpus
before existing local version/boundary/anchor/hash resolution returns text/links.

Query vectors use existing model/dimensions but are stored separately from passage
vectors. Exclusive cache reservations prevent blind paid repeats; fail incomplete
cache states without overwriting. Runtime clears only a temporary CLI inherited
OpenAI-key override before local-file loading; no secret is inspected/displayed.
Validate options, retained artifacts, project and hosted readiness before spending.

Evaluation expectations/top-three limits were fixed before live embeddings. Four
of five positive cases found all expected support. Broad cross-source heart-change
question found speech 72-76 first but missed Moroni 46-48 within top three; preserve
this miss, don't weaken expectations or force both sources into every result.
Unrelated sourdough control still returns candidates (leading cosine ~0.084): no
automatic abstention implemented and a single negative cannot calibrate a cutoff.
Evaluation exits nonzero for the known positive miss. Expand held-out evaluation,
refine source coverage and add answerability safeguards before generated answers.
Detailed results and commands: [retrieval notes](../frontend/src/server/retrieval/README.md).

## Implemented: offline retrieval baseline (2026-12-07)

Following completion of bounded storage, the user requested the next task. Begin
Milestone 4 with an offline, independently testable slice, not new paid calls or
hosted mutations. [Retrieval](../frontend/src/server/retrieval/README.md) uses exact
cosine scan over supplied records/query vectors. Both existing embedding IDs share
provider, model/revision, dimensions and encoding, so can be compared across sources;
passage preprocessing differences do not imply different vector spaces. Retired and
null-vector chunks are excluded; source filters precede ranking/limit. Reject
unknown configurations, malformed/zero vectors and broken identities. Stable ID
tie-breaking makes ordering deterministic. No calibrated answerability cutoff.

Resolve exact matched text through injected existing registered source adapters,
using retained PDF/HTML rather than arbitrary URL fetching. Require unchanged
publication metadata, parser/chunker IDs, whole-unit ranges/anchors and exact content
hash. Reuse citation strategies: scripture verse ranges and verified BYU section
links. Do not build text fragments from body-only text when page-level uniqueness
is unverified. No passage text or derived labels added to persistence records.

This local baseline deliberately does not choose hosted retrieval access or expose
any browser policies/routes. All 37 self-matches verify wiring/integrity, not semantic
quality on user questions. Question embeddings, hosted vector search, known-question
evaluation, neighbor expansion/overlap merging, production resolution, keyword/hybrid
search and generated answers remain separate steps. Completed passage embeddings,
original preparation files and hosted migration/import must not be rerun.

## Implemented: bounded sample persistence (2026-12-07)

The user explicitly authorized the previously deferred storage task for the two
retained samples only. Reviewed the saved ERD PDF visually and by text, existing
migration/client/configuration and hosted schema before changing anything. The
configured URL, documented development project and authenticated CLI listing agree
on `ccvxbezixnmbphxnvhur`; it had only the foundation migration and no public tables.

The [storage migration](../database/migrations/20261208030000_sample_storage.sql)
preserves the exact 13 PUBLICATIONS and 13 CONTENT_CHUNKS fields, fixing embedding
storage at vector(1536). No passage text, page metadata, duplicate publication
fields, derived labels, registry tables, import RPC or vector search index. Use
ERD source-specific metadata checks, positive inclusive ranges, SHA-256 hashes,
independent existing registry IDs 1/2, indexed publication FK with RESTRICT, and
active-range uniqueness. Embeddings remain nullable per ERD; imported real samples
require finite float32-compatible nonzero vectors. pgvector rejects nonfinite
coordinates. New registry IDs require reviewed constraint expansion, not redefinition.

Storage is administrative/server-only: enable RLS with no browser policies and
revoke PUBLIC/anon/authenticated privileges. service_role gets SELECT/INSERT only,
not UPDATE/DELETE. Browser reads, user ownership and retrieval access are not
decided by importing a shared corpus. Existing health access remains unchanged.

The [sample validator](../frontend/src/server/ingestion/sample-storage.ts) checks
exact records against the unchanged source-neutral offline pipeline, including
source hashes, whole-unit boundaries, IDs, processing configurations and receipts.
The importer additionally pins the originals and the completed real artifact by
SHA-256. This guards this known artifact against fake substitution; it is not
provider-signed provenance or a general-purpose import format. Text/token data
remain transient. No new OpenAI calls or source fetching occur.

Use one transaction with writer serialization and float32-normalized equality:
insert the complete absent batch, accept only an exact complete repeat as a no-op,
and reject partial/conflicting batches or extra chunks under these publications.
Never overwrite, delete or retire existing IDs, metadata or vectors. Unrelated
publications survive. Source-change/retirement and future citation-table policies
still require separate design; no citation table is introduced here.

The explicit CLI checks the configured project and uses the installed Supabase
CLI's private login, with runtime credentials never displayed or inspected. The
CLI SQL transport has no bind-parameter option, so JSON is encoded as escaped
PostgreSQL text literals with standard_conforming_strings=on; it is not evaluated
as SQL syntax or interpolated into shell commands. Temporary payloads are removed
and raw diagnostics suppressed. No privileged browser/app client is added.

Validated locally in disposable PostgreSQL 17/pgvector, then applied migration and
its history in one transaction. Hosted constraints, privileges and RLS checks
passed before import. Real import succeeded and independently verified 16 Moroni
and 21 Uchtdorf active chunks, all 1536-dimensional. Original local artifacts and
immutable registry definitions remain unchanged. Broader ingestion, retrieval,
generation and production lifecycle are not implemented by this task.

## Accepted: scriptures and BYU Speeches only

On 2026-12-03, the user limited the project's source corpus to scriptures (the
Standard Works) and BYU Speeches. This applies to ingestion, retrieval, generation
context, and source filters. General Conference, Church manuals, and other
collections in earlier discussions and the original proposal are outside the
current scope. This scope decision does not establish content permissions.

The user's direction is to store embeddings and URLs/locators, then resolve
passage text for generation. For the current local prototype, scripture text will
come from retained user-supplied PDFs, not automated Church website fetching;
BYU speech text will come from verified speech pages, subject to recorded access
permissions. Production PDF availability/deployment remains unresolved.
A citation URL and the permitted content-fetch
location may differ. Scripture citation URLs can be constructed from structured
references; BYU speech URLs should be discovered and verified, since title and
speaker slugs are not reliably derivable. Exact fetch/parsing behavior remains
unresolved; no content resolver has been implemented by this documentation task.

The initial policy agreed on 2026-12-05 is three whole verses per scripture chunk
and enough whole BYU paragraphs to reach at least 800 cleaned characters including
spaces. Grouping restarts at scripture chapters/sections or speech section headings;
short final chunks are retained, and lists stay with their introducing paragraph.
No embedding overlap is planned. Exact normalization, separator counting, long-unit
handling and parser definitions remain unresolved, so registry IDs remain unassigned.
Embeddings must represent passage text, not its URL. At retrieval time, the proposed
initial implementation adds one neighboring verse/paragraph on either side within
the same chapter/section, merging overlapping ranges. Cite actual supporting units,
not automatically the expanded range. These policies are not implemented yet.

## Accepted: integer identifiers for parsing, chunking, and embeddings

On 2026-12-04, the user chose to retain `parser_version`, `chunking_version`, and
`embedding_model` on chunks as positive integer identifiers instead of repeated
text descriptions/model names. Each identifier refers to one centrally defined,
immutable strategy or embedding configuration. The three identifier namespaces
are independent; their numbers do not need to match.

The [ingestion and indexing strategy](../README.md#ingestion-and-indexing-strategy)
is the documentation home for the definitions, with executable settings to live
in shared ingestion configuration when implemented. It includes dedicated
parsing, chunking and embedding registry tables with unassigned placeholders.
No actual identifiers,
parser rules, final chunking strategy, or embedding model have been assigned by
this decision. Lookup tables are an optional later enforcement mechanism, not
an implemented or required schema addition.

Parser definitions include source applicability, extraction and normalization
rules. Chunking definitions include size, boundaries, overlap and token handling.
Embedding definitions include provider, model/revision where available, dimensions
and input settings; the numeric ID itself is not a provider model identifier.
Reject unknown IDs. Preserve each old definition and assign a new ID when its
behavior changes. Reprocess affected chunks when parsing/grouping changes and
re-embed when embedding configuration changes, retaining existing citation
targets. Retrieval must resolve the selected embedding ID to compatible query
settings; vectors with equal dimensions are not necessarily compatible.

This supersedes the text types last verified in the Lucidchart chunk entity on
2026-12-03. This task updates documentation only; Lucidchart, application tables,
and migrations have not been changed to implement the integer identifiers.

## Accepted: one repository and one Next.js application

The user selected Next.js with TypeScript, Supabase, Tailwind CSS, shadcn/ui,
Vercel AI SDK, and PostgreSQL with pgvector on 2026-12-03.

The application lives in `frontend/` to preserve the proposed repository layout.
Although the folder is named frontend, Next.js also hosts its server routes and
application logic. Use `src/server/` for backend modules instead of introducing
a separate Python service. This gives the project one language, dependency
lockfile, and application process.

## Accepted: separate the three processing responsibilities

- Ingestion imports permitted materials, resolves source-specific structures,
  splits content, and creates embeddings.
- Retrieval searches and ranks chunks, then resolves references to passage text.
- Generation builds model context and produces answers with verified citations.

Keep these independently testable. Source-specific ingestion adapters can be
introduced as sources are implemented; the scaffold does not presume a common
HTML structure or implement scraping.

## Accepted: hosted PostgreSQL with a fixed pgvector readiness probe

On 2026-12-03, enabled pgvector 0.8.2 in the `extensions` schema of the existing
Supabase development project `ccvxbezixnmbphxnvhur`. The migration is versioned in
[`database/migrations/`](../database/migrations/); it was applied using Supabase
MCP and its local filename matches the remote migration version.

The Next.js server uses the existing Supabase client and an active publishable
key to call a fixed, read-only `public.database_health()` function via the Data
API as `anon`. This verifies real SQL execution and expected vector distances
without a database password, privileged API key, application tables, or stored
test fixtures. The function runs with caller privileges and a fixed empty search
path. Only the probe's explicit grants are added; no application data is exposed.

`/api/health` remains the liveness check. `/api/health/database` is an uncached
readiness check that validates the returned distances and returns HTTP 503 for
failures. No API or database error details are returned to the browser.

Three-dimensional artificial test vectors do not decide the production embedding
dimensions, model, or retrieval metric. These remain open until ingestion/schema
design. No application entities were added or ERD relationships changed.

## ERD review

**Current local reference:** the user supplied a readable
[ERD PDF snapshot](erd/gospel-library-ai.pdf) on 2026-12-05. It is saved unchanged
in the repository with [provenance notes](erd/README.md). Use its field names and
relationships for implementation and examples. This export already has integer
processing references; earlier statements below about text types describe the
older 2026-12-03 review, not the newly supplied export.

All 12 canvas items, including the six entities and accompanying design notes,
were read on 2026-12-03. The ERD describes:

- Users owning conversations, which contain messages.
- Publications containing content chunks with references and embeddings.
- Citations connecting messages to chunks with an explicit citation order.

The ERD identifies itself as a preliminary class-project schema. Proposed
constraints and indexes in its notes have not been applied as migrations.
Balanced mode (summary and citations) is the first workflow. Multiple modes and
advanced follow-up behavior can be implemented later.

On 2026-12-03, updated the Lucidchart entity boxes through the browser at the
user's request and verified all 12 canvas items after reloading:

- PUBLICATIONS now has 13 fields, including separate citation/fetch URLs,
  scripture edition, collection, book, chapter/section, and speech date. Its
  source types are `scripture` and `byu_speech`.
- CONTENT_CHUNKS now has 13 fields after the user's redundancy review.
  Inclusive `start_unit`/`end_unit` boundaries and optional anchors resolve
  whole verses or paragraphs. Hash, parser/chunking versions, embedding model,
  creation time and `retired_at` support validation and preserving citation
  targets. Removed `section_reference` (derive the display label), `locator_type`
  (derive units from publication type), `chunk_index` (sort by start/end units),
  and `embedding_dimensions` (fix dimensions in the vector-column definition).
- MESSAGES now has six fields, including required `message_index`. Its alternate
  key is the composite `(conversation_id, message_index)`, not a globally unique
  message index.
- USERS, CONVERSATIONS and CITATIONS retain their prior entity rows. Design notes
  specify range/source checks, required foreign keys, citation ordering and
  active-chunk uniqueness on
  `(publication_id, chunking_version, start_unit, end_unit)` where
  `retired_at IS NULL`. Retired chunks remain available to saved citations.

For the MVP, each chunk covers whole verses or paragraphs within one publication;
overlap may be added without changing this locator structure. Splitting within a
single paragraph or verse requires more precise locators before implementation.
Query vectors must match the active chunks' embedding model/configuration; equal
dimensions alone do not establish compatibility. A content hash detects changed
normalized text but does not preserve or recover the old passage.

The source-scope and retrieval notes matched those entity edits when verified;
the 2026-12-04 integer-identifier decision above is a subsequent documentation
change that has not been applied to Lucidchart. These are diagram
changes, not application-table migrations. Embedding configuration, exact BYU
paragraph parsing, overlap/token limits, permitted content access and Auth/RLS
implementation remain unresolved. Required foreign keys in the design notes
still need consistent NOT NULL declarations when the schema is implemented.

## Unresolved before database and ingestion implementation

- Whether user profiles reference Supabase Auth users, and the corresponding
  row-level security policies for conversations, messages, and citations.
- Whether conversations save automatically or only at a user's request.
- Record edition and permission evidence for the supplied English scripture PDFs
  and selected BYU speeches. The user's 2026-12-05 permission attestation is now
  recorded in AGENTS.md; do not repeatedly request it. The bounded sample records
  the supplied Triple Combination's 2013 edition. Preliminary scope is the Book of Mormon and speeches
  dated in calendar years 2024-2026; first examples are Moroni 7 and Dieter F.
  Uchtdorf's April 15, 2025 devotional.
- Implement runtime resolution from retained local scripture PDFs and verified
  BYU pages without storing passage text in the database; settle production PDF
  access and how full-text search would obtain its searchable representation.
- Embedding preprocessing/token policy, registry ID, distance metric and index
  strategy. Provider/model/dimensions selected on 2026-12-05: OpenAI
  `text-embedding-3-small`, 1536 dimensions; no embedding calls authorized here.
- Stable chunk identifiers and re-ingestion behavior with retained citation targets.
- Structured verse/paragraph range locators, normalized-text hashes to detect
  source changes, and parser/chunking versions for repeatable content resolution.
- Fetch-failure behavior, permitted caching, and preserving existing citations
  when chunks are re-embedded or re-chunked.
- Exact conversation-mode values and whether every mode is needed for the MVP.

Choose embedding dimensions before creating vector-column migrations. Resolve
passage access before implementing generation. Do not infer that a saved URL
alone gives the LLM the passage's contents.

## Implemented: bounded Balanced-mode interface simulation (2026-12-04)

The home route hosts a client-side study workspace. React state holds conversation
history only for the current page lifetime; refresh and leaving the page reset it.
Drafts clear when switching conversations. No authentication, saved history,
retrieval, generation or follow-up intelligence is implied by the interface.
Balanced is a fixed workflow label, not a control promising other modes.

A pure fixture module in `frontend/src/features/chat/mock-response.ts` selects
hand-picked scripture and BYU Speeches references for the next reply. Responses
are fixed faith/confidence examples regardless of question wording, explicitly
identified as such. Filters snapshot references at send time; earlier replies
remain unchanged. The scripture toggle covers the Standard Works as a source
category, but the only scripture fixture is Alma 32:27. The BYU fixture links to
the full speech, with no invented paragraph locator. Reference metadata/URLs
were checked, but citation access does not establish ingestion permissions.

This is a presentation boundary, not a proposed database schema or production
retrieval/generation contract. Existing server-only ingestion, retrieval and
generation boundaries remain untouched. Foundation diagnostics moved from the
home page to `/status`; the health endpoints are unchanged.

## Implemented: bounded citation-link utilities (2026-12-05)

Server-only, network-free utilities now construct English Book of Mormon verse
links and BYU speech citation links. The scripture builder uses canonical book
codes, chapter counts and a caller-supplied validated verse count. It is not a
PDF parser and does not support the other Standard Works yet.

The BYU builder accepts the actual verified speech URL rather than guessing slugs.
It generates a text-fragment link for an exact single paragraph found uniquely in
caller-supplied visible page text; whitespace and case are normalized for matching.
Missing/ambiguous text falls back to an existing section anchor or the full speech.
Both alternative URLs are returned explicitly. There is no browser-success detection
or automatic runtime fallback; text fragments remain browser-dependent. These
functions do not verify live content or permissions and retain no passage text.

The user reported that Moroni 7's scripture link and the Uchtdorf text-fragment link
worked in their browser. Its section anchor also worked, with the heading slightly
clipped. The integrated browser verified section scrolling but did not scroll for
the text-fragment test. This is evidence for those examples, not universal support.

Node's built-in test runner and native TypeScript support exercise the actual
utilities without an LLM, network, database or a new test-framework dependency.
An offline example command prints reusable function outputs. No UI integration,
source parser, ingestion job, registry assignment or database change is included.

## Implemented: local Moroni 7 preparation (2026-12-05)

The user confirmed course AI use and source-processing authorization; recorded in
[AGENTS.md](../AGENTS.md) without claiming independent license verification.
The [bounded sample](moroni-7-sample.md) pins the supplied 2013 PDF by hash, extracts
verses with page/bounding-box provenance and prepares 16 nonoverlapping three-verse
chunks using the existing citation utility. A Python PDF-tool adapter feeds a
server-only TypeScript chunker; this is not a second application service.

Source text and generated samples stay in ignored local storage, not database
columns. Strategy identifiers remain unassigned candidate values, not production
registry IDs. Selected future model: OpenAI `text-embedding-3-small`, 1536
dimensions. No network ingestion, API calls, embeddings, database/schema changes
or secret inspection were performed. Full tokenizer/input-limit policy, immutable
registry definitions, general parsers and production resolution remain future work.

## Corrected: ERD-shaped samples and citation strategies (2026-12-05)

The initial preparation manifest was not shaped like ERD records. At the user's
direction it has been replaced with one PUBLICATIONS row and 16 CONTENT_CHUNKS
rows using exactly the exported fields. Removed PDF pages/bounding boxes, source
descriptions, derived labels/URLs, duplicated publication metadata and stored
chunk text. Only minimal temporary numbered-verse text remains as separate parser
input for hashing and future embeddings; it is not a persistence entity. The local
PDF location uses `fetch_url`; citation destination uses `source_url`.

Parser 1, chunker 1 and embedding configuration 1 are now independently defined
in the [immutable registry](../frontend/src/server/ingestion/registry.ts). This
supersedes the earlier sample's unassigned IDs. Embeddings remain null because no
API calls occurred. Configuration 1 specifies the selected model/dimensions,
float encoding, exact passage input and an 8,000-token application ceiling;
token counting/enforcement must be implemented before any future provider call.
Fixture IDs are stable but do not implement production re-ingestion/lifecycle.

Citation construction now uses a typed Strategy contract, separate scripture/BYU
implementations and an injected strategy registry/dispatcher. Existing named
functions remain compatible wrappers, including existing validation, URL cleanup,
text-fragment encoding and explicit alternatives. Future sources can add a
strategy without extending a central conditional function. This is extensibility,
not authorization to expand the current ingestion corpus. No schema, SQL,
retrieval, generation or application source-filter changes were made.

## Implemented: bounded Uchtdorf paragraph sample (2026-12-05)

At the user's request, fetched only the named public 2025-04-15 Uchtdorf speech
without credentials and retained its HTML under ignored local source storage.
The [sample](uchtdorf-sample.md) parses 78 body paragraphs across seven real
heading anchors, attaches two lists to their introductions, excludes recognized
footnote markers and terminal copyright text, and produces 21 whole-paragraph
chunks. Count at least 800 Unicode code points in joined input including spaces
and two-LF separators; reset at headings and retain shorter section-final groups.
This replaces the older paragraph-pair preview as the implemented sample policy.

New immutable parser/chunker/embedding configuration IDs are 2 in independent
registries; existing ID 1 definitions remain unchanged. Embedding configuration 2
uses the same selected OpenAI model/dimensions and input cap as 1 but explicitly
describes chunker 2 input. No embeddings were generated. The ERD-shaped output has
one publication with verified speech metadata and 21 linked chunks, no extra
columns. Paragraph numbers are local locators, not fabricated URL anchors.
Public citation destination and content URL are identical, so `fetch_url` is null;
runtime source resolution remains future work. Normal preparation is offline,
and a changed source snapshot fails before replacing retained HTML.

## Accepted and implemented: one offline ingestion coordinator (2026-12-05)

The user approved steps 1-4 of the refactor and explicitly excluded embedding
implementation (step 5). The [pipeline](../frontend/src/server/ingestion/README.md)
composes a SourceParser and a ChunkingStrategy through shared interfaces. Scripture
and speech chunking algorithms implement the same contract; their legacy function
signatures remain compatible. Source-specific parser adapters invoke the existing
Python tools without shell commands or fetching; neither parser was generalized.
Citation strategies remain separate and are used by adapters to produce canonical
publication metadata. No validator class or shared inheritance hierarchy is needed.

The coordinator validates registered processing IDs and source metadata, checks
complete numbered units, passes readonly frozen copies to the selected chunker,
and checks exact coverage, text, anchors and boundary preservation before invoking
one ERD record builder. That builder strips temporary passage text, hashes the
exact chunk input and emits only existing publication/chunk columns with null
embeddings. The sample I/O helper writes final records only after success and
retains the existing creation time and fixture IDs.

The source-neutral boundary key is transient parser output, not a new ERD field.
There are no source-specific conditional dispatch branches in the coordinator.
Existing immutable registry definitions/IDs remain unchanged: both sample JSON
files are byte-for-byte identical to their pre-refactor outputs. Future source
support requires a suitable parser/configuration and chunking strategy rather
than separate record assembly. Production IDs/retirement, tokenizer/input limits,
embedding-provider abstraction/calls and persistence are intentionally deferred.

## Implemented: shared offline embedding stage (2026-12-07)

The user explicitly authorized offline implementation/testing, not the deferred
paid sample run. [Embedding utilities](../frontend/src/server/ingestion/embeddings.ts)
use pinned `js-tiktoken` 1.0.21 with bundled `cl100k_base` ranks, matching OpenAI's
model mapping. Count exact chunk strings including separators; special-token
spellings are ordinary source text. Reject empty/whitespace-only input and counts
above 8000 without truncation, splitting, added labels or normalization. This
implements the existing immutable embedding configurations 1 and 2, not a changed
input policy; registry definitions remain untouched.

The source-neutral coordinator now enforces token limits during preparation.
`prepareOfflineEmbeddings` adds an explicit injected-provider rehearsal; its shared
provider contract returns indexed entries checked at runtime. Require matching
result count, unique zero-based in-range integer indices, exactly 1536 finite
numbers, and restore input order from indices. Any invalid response or provider
error rejects the whole operation, with no successful partial output or retries.

Remote providers are refused by the offline runner; no real adapter/default client
or credential access exists. Fake results are explicitly labeled and separated
from the unchanged ERD records, which retain null embeddings. The two existing
sample commands do not inject a provider or persist fake vectors. Tokens/vectors/
chunk-ID mapping are transient rehearsal data, not new record columns. A future
real-provider adapter and persistence path require separately scoped work.

See [primary references and contract](../frontend/src/server/ingestion/README.md#offline-embedding-rehearsal).

## Implemented: opt-in real OpenAI adapter; live run blocked by authentication (2026-12-07)

The user explicitly authorized using the locally configured OpenAI API key for
real embeddings on the same 37 retained chunks. This supersedes the earlier
offline-only scope for this bounded execution, not for database work/new sources.
The command may load the key at runtime; no secret values are displayed or inspected.

Added a server-only adapter using built-in fetch against the fixed official HTTPS
embeddings endpoint. It sends exact passage strings with the unchanged registry
model, 1536 dimensions and float encoding. Validate provider limits, refuse
redirects, timeout after 60 seconds, sanitize HTTP/transport errors and never retry
automatically. Shared token/index/vector validation is reused rather than copied;
the real path additionally validates response model/usage and rejects fake providers.

The coordinator exposes transient preflight plans so the CLI checks both rebuilt
source samples against retained records before spending anything. Only successful
real responses can fill the existing embedding field; no other ERD column changes.
The separate opt-in CLI reserves an ignored output exclusively and writes a single
complete `{ records, run }` result after both sources succeed. Original null-vector
samples remain unchanged. Failed reservations prevent blind reruns/duplicate costs.

First live execution reached OpenAI but the first request returned HTTP 401;
no real vectors were obtained and the second request was not made. The empty
local reservation was retained. Correct local API authentication before another
explicit attempt; do not infer that configured credentials are valid. No credential
inspection, new source fetching, database/schema changes, retrieval or generation.

### Resolution: successful real sample execution (2026-12-07)

The updated local-file API key worked after clearing an overriding inherited
OPENAI_API_KEY only in the temporary launching process, without inspecting any
credential or changing saved/system settings. Both sources completed: 37 real
1536-dimensional vectors, 5859 provider-reported tokens. Complete ERD records and
separate run metadata now exist at ignored data/embeddings/sample-openai.json;
null-vector preparation artifacts remain unchanged. Validate the saved result
offline rather than rerunning paid requests. Persistence/retrieval remain deferred.

## Pre-rebuild integration status — 2026-12-10

- Current milestone: ingestion/search integration.
- At this point: the full Study Resources collection had 14,499 chunks; total
  seven publications / 29,073 chunks. Existing corpus unchanged; saved-vector
  SQL probes passed. The later entry rebuild below supersedes these counts.
- Architecture: retain current work-aware retrieval and immutable processing IDs;
  archived generic collectors receive new parser IDs 10?12, never redefine 4?9.
  Generic catalogue CLI is retained separately, not substituted for the working
  scripture/Study pipelines. Its new parser IDs are not enabled for hosted import;
  schema authorization/testing is required before using that alternative store path.
- Blocker at this point: application HTTP search timed out; migration
  `20261210040000_search_timeout.sql` was then unapplied. It was applied and
  preserved by the later entry migration. Study migration 03 remains at its
  already-applied version. No paid embeddings had yet been repeated.
- Integration complete: all local branch histories reconciled; active worktrees
  synchronized. Combined checks pass. Next: diagnose query performance and rerun
  cached, no-new-embedding HTTP verification.
- Workflow: one active implementation task; start from main and integrate back
  before starting another. Keep local paid artifacts independent of Git history.

## Study Resources entry chunking and active scope — 2026-12-10

- Retain Bible Dictionary, Guide to the Scriptures, and JST only in the active
  Study Resources publication. Keep the 2,342 source entries organized by section
  and entry ordinal; repeat entry/heading context in every chunk and cap each
  chunk at two whole paragraph-like units. Keep table rows standalone.
- Use parser 9 unchanged and add immutable chunker/embedding configuration 7.
  Store no passage text or derived labels in database rows; preserve actual
  source anchors and verified beta citation URLs while filtering on the canonical
  www publication URL.
- Add and verify all 6,165 replacement vectors before deleting legacy v6 rows.
  Remove dependent citation rows only after user approval; retain publication
  metadata, scripture/BYU data, unrelated citations, and old local snapshots and
  paid vectors.
- Applied migration `20261210050000_study_resource_entry_chunks.sql`; active
  totals are seven publications / 20,739 chunks. Hosted self-vector retrieval for
  both Faith entries resolves correctly. Natural-language retrieval and answer
  generation against the new index remain to be tested.
