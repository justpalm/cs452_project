# Architecture decisions

## Accepted: scriptures and BYU Speeches only

On 2026-12-03, the user limited the project's source corpus to scriptures (the
Standard Works) and BYU Speeches. This applies to ingestion, retrieval, generation
context, and source filters. General Conference, Church manuals, and other
collections in earlier discussions and the original proposal are outside the
current scope. This scope decision does not establish content permissions.

The user's current direction is to store embeddings and URLs/locators, then fetch
passage text for generation. A citation URL and the permitted content-fetch
location may differ. Scripture citation URLs can be constructed from structured
references; BYU speech URLs should be discovered and verified, since title and
speaker slugs are not reliably derivable. Exact fetch/parsing behavior remains
unresolved; no content resolver has been implemented by this documentation task.

Candidate chunk sizes are three verses for scriptures and two paragraphs for
speeches. These are starting points for evaluation, not finalized rules. Chapter
and speech boundaries, short final chunks, long paragraphs, overlap, and parser
versioning still need decisions. Embeddings must represent the passage text,
not the URL itself.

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
- Which permitted scripture dataset and BYU speeches to ingest first, including
  scripture edition and language.
- How to obtain passage text at runtime when chunks store references rather
  than text; how full-text search will obtain its searchable representation.
- Embedding provider, model, dimensions, distance metric, and index strategy.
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
