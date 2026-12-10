# Development roadmap

Condensed 2026-12-09 from recorded work through 2026-12-08. Results below are
historical verification, not checks rerun during this documentation cleanup.
This is current project status, not the [daily class log](../log.md).

## Current milestone

Milestone 3: remaining Standard Works offline preparation; Milestones 4–5:
full-Book-of-Mormon/BYU retrieval and grounded-chat prototype, still under evaluation.
Prioritize one reliable question-to-answer workflow before further expansion.

## Completed work

- **Foundation/interface:** one Next.js app, Supabase/pgvector readiness checks,
  source filters, conversation sidebar and streaming/loading/cancel/retry/error states.
  Browser-local history replaced the earlier memory-only simulation.
- **Original samples:** Moroni 7 (48 verses → 16 chunks) and Uchtdorf's 2025-04-15
  speech (78 paragraphs → 21 chunks), shared offline pipeline, immutable registries,
  token counting and validated real embeddings. Original null-vector preparations
  preserved; 37 completed vectors used 5,859 provider-reported tokens.
- **Hosted corpus:** storage/search migrations and RLS/grants verified. Full Book
  of Mormon plus one speech: 240 publications / 2,299 chunks; 2,262 new vectors
  imported without regenerating originals. Known hosted Book of Mormon self-match
  verified. Exact-repeat imports are no-ops; conflicts/partial batches are rejected.
- **Retrieval/generation:** restricted server search, pinned local text/hash
  resolution, cosine/lexical ranking, source coverage, neighboring context,
  insufficient-evidence handling and screened citation IDs. One supported live
  generation and unsupported decline passed before full-corpus transport changes.
  This does not verify the current full-corpus application path end-to-end.
- **Remaining scriptures:** 1,348 retained English D&C/PGP/KJV pages replayed
  offline. Current v2 plan: 35,391 numbered verses, 71 searchable prose paragraphs,
  12,275 chunks / 1,173,051 tokens; maximum 634 per input. Excludes 28 reviewed
  signatures/closing notes/labels; retains substantive declarations, all 32
  facsimile-explanation paragraphs and seven Cowdery paragraphs. Sources and
  pre-exclusion plan remain unchanged. See [workflow](scripture-expansion.md).

## Architectural decisions

- Full-stack server code stays in Next.js; ingestion/retrieval/generation remain
  independently testable. Server-only Supabase access; no browser corpus access
  and no silent 37-chunk fallback when the service key is missing.
- Store embeddings, metadata and locators, not passage text. Resolve against
  pinned retained sources and verify exact chunk hashes before generation.
- Current user-confirmed ERD is authoritative; existing storage still differs
  in book/chapter placement. See [ERD notes](erd/README.md).
- Immutable registry definitions are authoritative in
  [code](../frontend/src/server/ingestion/registry.ts). Expansion parser IDs 4/5,
  paragraph chunker 3 and embedding configuration 3 now exist there, despite older
  workflow notes saying registration is pending. Their database constraint/RPC,
  record mapping and end-to-end use need reconciliation/verification; definitions
  alone do not establish a completed import.
- Details and authorization boundaries: [decisions](decisions.md).

## Verification and quality limits

- Latest recorded expansion checks (2026-12-08): 83 Node tests, typecheck and
  production build passed; unchanged collector had 14 passing Python tests.
  Full-repository lint reported a pre-existing chat-workspace apostrophe error
  plus four script warnings; unrelated edits were left untouched.
- Earlier storage/search checks passed disposable PostgreSQL/pgvector constraints,
  atomic rollback/repeat/conflict behavior, role/RLS restrictions and hosted audits.
  Offline retrieval resolved all 37 original self-matches; this proves integrity,
  not natural-language relevance.
- Frozen 20-question draft: ten development / ten held-out. Original exact-cosine
  development baseline: any listed support 5/5; complete support 4/5; required
  groups 5/6; correct negative rejections 0/5; mistaken rejections 0/5; integrity
  30/30. Quality exit 1 is expected, not an infrastructure failure.
- Later local chat ranking found both sources for the previously missed
  heart-change example; sourdough was declined in a live route check. These
  individual checks are not a new full evaluation score. Held-out searches remain
  untouched; labels, passage relevance, answers and citations need student review.

## Blockers

- Last app-runtime check lacked `SUPABASE_SERVICE_ROLE_KEY` locally. Configure it
  privately, without inspecting/sharing secrets, before a full-corpus app smoke
  test. This historical note is not a fresh credential check of this worktree.
- Remaining-scripture embedding/import/live retrieval is unverified. Reconcile
  current ERD mapping, registry/constraint support, citations and resolution first.
- Production retained-source availability, content updates/retirement, Auth/RLS
  for user-owned history and broad retrieval/answer quality remain unresolved.

## Next steps

1. Review current schema/record code against the confirmed ERD; verify expansion
   configuration wiring and constraints without reopening the design choice.
2. Extend/verify non-Book-of-Mormon citation validation and filtered paragraph
   resolution. Confirm exact v2 inputs and a fresh cost estimate before any
   separately authorized checkpointed embedding/import work; never redo completed runs.
3. Run configured full-corpus application retrieval/generation smoke checks;
   distinguish hosted self-match, app transport and answer quality results.
4. Review development labels/relevance, evaluate a meaningful ranking/abstention
   candidate, then freeze it before explicit held-out evaluation.
5. Verify citation/answer quality, errors, latency/cost and deployment source access.

## Milestones

1. **Foundation:** frontend, server and database communicate.
2. **Interface:** usable simulated workflow (implemented; now extended to chat).
3. **Ingestion:** permitted sources process/index consistently; samples and Book
   of Mormon verified, remaining scriptures only prepared.
4. **Retrieval:** relevant passages with valid references; prototype implemented,
   quality review and held-out evaluation pending.
5. **AI integration:** grounded answers with clickable citations; prototype
   implemented, full-corpus runtime verification pending.
6. **Evaluation/refinement:** accuracy, citations, performance, costs and final demo.

Update the current milestone, completed work, architectural decisions, blockers
and next steps from verified evidence or explicit user reports. Keep procedural
detail in subsystem runbooks and dated activity in logs, not repeated here.
