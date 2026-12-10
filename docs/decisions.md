# Architecture decisions

Condensed 2026-12-09. This records current choices, not a chronological transcript.
Use the [roadmap](roadmap.md) for status and subsystem runbooks for procedures.
Older proposal/diagram notes do not override later explicit user decisions.

## Scope and application structure

- Corpus: Standard Works and BYU Speeches only (2026-12-03). General Conference
  and manuals are excluded. MVP: Balanced answer summary plus clickable citations.
- One Next.js App Router/React/TypeScript application in [frontend/](../frontend/),
  with Tailwind, shadcn/ui, Supabase/PostgreSQL/pgvector and Vercel AI SDK.
  Thin routes delegate to [server-only modules](../frontend/src/server/README.md);
  no standalone backend. Ingestion, retrieval and generation remain independent.
- Conversation history is browser-local `localStorage`, validated server-side and
  never treated as authoritative evidence. Auth/account-synced history is deferred.

## Authorization and retained artifacts

The user attested to course AI-use and source-processing permissions on 2026-12-05.
Do not repeatedly request them for authorized work; this is not independent license
verification. A URL, roadmap or implemented adapter does not authorize new execution.

Completed bounded stages (historical authorization, not instructions to rerun):

- Moroni 7: local PDF extraction/preparation; Uchtdorf's 2025-04-15 *Joyfully Receive
  the Unexpected Messiah*: one public fetch, then offline preparation.
- 2026-12-07: real OpenAI embeddings for those 37 chunks, then explicit development
  storage migration/import and restricted search/question-embedding evaluation.
  Original null-vector samples remain intact. Real output:
  `data/embeddings/sample-openai.json` (ignored), 37 vectors / 5,859 input tokens.
- Initial HTTP 401 attempts produced no usable embeddings. The successful retry
  cleared an overriding inherited `OPENAI_API_KEY` only in the temporary command
  process; no value was inspected/displayed or system setting changed. The completed
  artifact must not be overwritten or its paid run repeated.
- Six initial query embeddings used 76 tokens; four additional development questions
  used 52. Reuse exact-string query caches; do not repeat paid requests to verify them.
- Later recorded work added full Book of Mormon vectors/storage and grounded chat.
  Earlier sample-only exclusions describe those earlier tasks, not a claim that
  generation is still absent. Preserve completed records/vectors and verify current
  task authorization before further paid/network/database actions.
- 2026-12-08 remaining-scripture scope: collect and prepare English D&C (including
  Official Declarations), PGP and complete KJV. Published written facsimile
  explanations only; no images/generated interpretations. Joseph Smith—Matthew
  included; study aids/JST appendix deferred. No additional BYU fetches or BoM refetch.
  Current recorded expansion result is offline preparation, not paid execution,
  database import or live chat availability.

Runtime credential use is allowed for authorized commands, never inspection/display.
Keep source snapshots, preparations, embeddings, caches and reports ignored and
separate. Incomplete/unknown paid outcomes require investigation, not automatic retry.
Every new import uses `import-source-material`; improve it as verified lessons emerge.

## ERD and persistence

Read the [current PDF and provenance](erd/README.md) before entity/migration/record
work. Confirmed design (2026-12-08) is settled; do not ask which ERD to use.
Current PDF puts book/chapter on chunks; implemented sample storage keeps them on
publications. Reconcile in a bounded implementation task, preserving existing data.

- Store metadata, locators, hashes and vectors, **not passage text**, PDF pages,
  duplicated publication fields or derived chunk labels. `source_url` is the public
  citation destination; `fetch_url` records a different permitted content location.
- Whole-unit inclusive ranges and real anchors locate content. Display references
  and ordering are derived. Sub-verse/paragraph splitting requires finer locators.
- Existing storage uses vector(1536), source/range/hash/configuration checks,
  indexed publication FK with RESTRICT and unique active publication/chunking/range
  keys. Embeddings can be null in preparation; real imports require valid vectors.
- RLS enabled, no corpus browser policies, PUBLIC/anon/authenticated access revoked.
  Service role has SELECT/INSERT, not UPDATE/DELETE. Search EXECUTE is service-only.
  Existing read-only health probe remains separate and accessible as designed.
- Import atomically: complete absent batches insert; exact complete repeats no-op;
  partial/conflicting batches fail without overwrites, deletes or retirement.
  Preserve unrelated publications and prior citation targets. Production update/
  retirement lifecycle and user-owned history policies remain separate designs.

Procedures, migrations and verification: [database runbook](../database/README.md).

## Ingestion and indexing strategy

The [immutable registry](../frontend/src/server/ingestion/registry.ts) is the single
source of exact rules. `parser_version`, `chunking_version` and `embedding_model`
are independent positive-integer ID spaces, not provider names. Reject unknown
IDs; never redefine assigned IDs. Changed parsing/grouping requires reprocessing;
changed embedding settings require compatible passage/query re-embedding under
a new configuration. Matching dimensions alone does not prove compatibility.

- Coordinator composes source parsers and chunking strategies; checks complete
  numbered units, boundaries, exact coverage and unchanged text before record
  assembly. Frozen transient text/anchors support hashing, not extra DB columns.
- Scriptures: three whole verses, two-LF separators, chapter/section boundaries.
  BYU: whole paragraph units to at least 800 Unicode code points including spaces/
  separators, restart at real headings, lists attached to their introducing unit.
  Retain short final groups; no overlap/splitting/truncation in embedding inputs.
- Model: OpenAI `text-embedding-3-small`, 1536 dimensions, float encoding,
  exact passage input without labels/URLs. Bundled `cl100k_base` token counting
  enforces nonempty input and an inclusive 8,000-token ceiling.
- Validate provider count, unique zero-based indices, finite 1536-dimensional
  vectors and ordering; real outputs also validate model/usage. Reject malformed
  or partial responses. No automatic retries; fake rehearsal vectors stay explicit,
  in-memory/separate from persistable records.
- Registry IDs: parser 1 = Moroni PDF, 2 = retained BYU speech, 3 = BoM web chapters,
  4/5 = expansion verses/filtered prose; chunkers 1/2/3 = verses/BYU/special prose;
  embedding configurations 1/2/3 describe their respective exact inputs.
  Presence of expansion definitions does not verify mapping, DB constraint/RPC
  compatibility or end-to-end execution; older workflow registration notes lag code.

Expansion v2 excludes reviewed signatures/sign-offs/closing notes/publication labels
by actual anchors, preserving original sources, substantive declarations, facsimile
explanations and Cowdery prose. Filtered paragraph ordinals are not verse/figure
numbers. Keep original anchors; never group across excluded spans. Resolution must
reproduce exactly the same filter/ordinal policy. Original plan is superseded,
not an alternative current embedding input.

Runbooks: [pipeline/embedding](../frontend/src/server/ingestion/README.md),
[Moroni](moroni-7-sample.md), [Uchtdorf](uchtdorf-sample.md),
[remaining scriptures](scripture-expansion.md).

## Retrieval, resolution and citations

- Exact cosine scan is the original baseline; source/active/non-null/compatible
  filters precede limit, with stable ties. Reject malformed/zero vectors.
  Hosted `search_sample_chunks` searches all compatible rows despite its name;
  it uses SECURITY INVOKER, empty search_path and service-role-only EXECUTE.
  The development CLI's private administrative read-only transport is not the
  app/browser credential boundary.
- Full-corpus app search requires server-only `SUPABASE_SERVICE_ROLE_KEY`; no
  silent old-37-vector fallback. Validate returned rows and resolve known
  publications from hash-pinned retained snapshots, not arbitrary URL fetches.
  Verify metadata, processing IDs, ranges/anchors and exact content hashes.
- Chat ranking combines cosine/lexical evidence and two-source coverage; context
  adds at most one neighboring unit within source boundaries, merging overlaps.
  Context expansion does not change stored embeddings or justify broader citations.
- Citation strategies own source-specific validation. Book of Mormon URLs use
  canonical codes/chapter bounds and validated verse counts. BYU uses verified
  speech URLs and extracted section anchors, never guessed slugs/paragraph anchors.
  Exact single-paragraph text fragments require uniqueness in supplied visible page
  text; section/full-speech alternatives are explicit and browser-dependent.
  Resolver uses verified section links when page-level uniqueness is unavailable.
- Saved URLs are not source text or permission to fetch. Local resolution works;
  production retained-source availability and full-text indexing remain open.

Details: [retrieval runbook](../frontend/src/server/retrieval/README.md).

## Grounded generation

Server-only OpenAI `gpt-4.1-mini`, bounded output/history, verified passage context,
evidence separated from instructions and citation IDs restricted to retrieved chunks.
Low-evidence requests decline without generation. Browser receives screened citation
metadata, not vectors/credentials or direct database access. Similarity is not an
answerability probability. Current prototype does not establish broad answer accuracy.
See [generation modules](../frontend/src/server/generation/).

## Evaluation contract

Frozen draft set: 20 questions, ten development / ten held-out; all six previously
seen cases stay in development. Labels and per-passage relevance remain student TODO.
Compare identical frozen question/vector/filter/K workload hashes and record exact
implementation identity. Local float32-compatible and hosted results remain labeled.

Support groups accept any listed alternative within each group but require every
group for complete coverage. Sparse support labels cannot establish precision or
exhaustive recall. Report partial support, complete support, correct negative
rejections and false rejections separately; integrity failures stop scoring.
Reports are immutable/ignored, without passage text/vectors. Exit 0 = quality pass,
1 = completed quality fail, 2 = execution failure/not scored.

Original exact-cosine baseline failed cross-source complete support and all negative
rejections; later individual chat smoke checks are not a replacement evaluation.
Do not weaken questions, labels or K to hide misses. Held-out stays untouched during
tuning; freeze the candidate implementation and explicitly select/acknowledge held-out
before use. [Commands and metric details](../frontend/src/server/retrieval/README.md#frozen-bounded-evaluation-harness-2026-12-07).

## Open questions

- Reconcile implemented schema/record mapping with confirmed ERD and expansion IDs.
- Verify non-BoM citations and filtered paragraph resolution before expansion import.
- Production retained-source distribution, refresh/retirement and saved-citation survival.
- User-profile/Auth relationships, ownership RLS and account history persistence.
- Meaningful held-out quality, manual answer/citation review, cost/latency and deployment.
- PostgreSQL full-text/hybrid search representation without passage-text columns;
  vector-index strategy when needed. Current lexical ranking is not DB full-text search.
- Additional modes/follow-up intelligence and broader source collections remain deferred.
