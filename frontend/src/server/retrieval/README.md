# Retrieval

## Offline vector retrieval baseline

[searchVectors](vector-search.ts) accepts a supplied query vector and validated
publication/chunk records, not question text or a credential. It performs exact
cosine ranking, filters sources before top-k, excludes retired/null-vector chunks,
and checks vector-space compatibility using provider, model/revision, dimensions
and encoding. Existing configurations 1/2 are compatible despite different passage
preprocessing/chunking. Unknown configuration IDs fail rather than guessing.
Vectors must contain 1536 finite coordinates and have nonzero norm. Scaling before
normalization avoids overflow/underflow. Equal scores use ascending chunk IDs.

Default limit is 5 (allowed 1–20), default sources are scriptures and BYU Speeches,
and an empty source filter returns no matches. An optional cosine cutoff is in
[-1, 1]; the default -1 excludes nothing. No relevance threshold is calibrated:
scores are similarities, not confidence/probabilities or evidence that a question
is answerable. No embeddings are included in returned matches. These are internal
server results, not a browser DTO; publication metadata can include a local fetch
location. There is no route, UI, provider call or database transport in this module.

[resolvePassage](resolve-passage.ts) consumes a match plus injected parsed source
units and its registered parser/chunker. It requires matching publication metadata,
versions, exact chunk boundaries/anchors and SHA-256 of the exact original joined
text before returning a passage. It does not fetch arbitrary stored URLs. The
bounded check uses the existing local adapters: pinned scripture PDF and retained
BYU HTML for the original two records, plus the hash-pinned official Book of
Mormon chapter snapshot for the additional 238 chapter records. Missing/changed
inputs fail; there is no live-fetch fallback. The server maps publication IDs to
these fixed local source units, rebuilds the chapter's chunk boundaries and
verifies each returned content hash. Text and derived labels/links remain
transient; no database columns are added. Source hashes come from the retained
adapters/artifact, not merely from trusting a URL supplied in a record.

Scripture links cite the exact matched verse range. BYU uses a verified heading
anchor, falling back to the whole speech if absent. It does not claim paragraph
highlighting: body-only parsed text cannot establish text-fragment uniqueness
against live-page pull quotes. Results are candidate source passages, not generated
answers or assertions that every retrieved unit supports a user's question.

## Verification

From `frontend`, with the existing retained inputs and dependencies:

```powershell
npm test
npm run sample:retrieve:check
npm run lint
./node_modules/.bin/tsc --noEmit --incremental false
```

The six focused tests use synthetic geometry with independently known cosine
ordering/scores, source/active filters, deterministic ties, incompatible/invalid
inputs, numerical extremes, immutable inputs and passage-integrity failures.
The separate offline check validates the completed artifact via the existing
fingerprint-pinned storage preflight, then self-retrieves and resolves all 37 real
passages, checks both source filters and known Moroni 7:43–45/46–48 text/links.
This is a structural baseline, **not natural-language retrieval-quality evaluation**.
It loads no environment file and makes no API/database requests or vector writes.

## Live question-to-passage CLI

The user authorized the bounded next step on 2026-12-07. From `frontend`:

```powershell
# Local database tests; no OpenAI calls or hosted mutations:
npm run sample:search:test
# Live prototype; a NEW question incurs one embedding API call:
npm run sample:search -- --run --question "What is charity?" --source scripture --limit 3
# Fixed six-question evaluation; reuses its cache after the completed first run:
npm run sample:search -- --run --evaluate
# Read-only hosted function/history/permissions/corpus audit:
node scripts/verify-sample-search.mjs
```

The default command without `--run` only prints usage. Questions must be nonblank
and at most 2000 characters; source is `scripture`, `byu_speech` or `all` (default),
limit is 1–20 (default 3). Query strings are embedded exactly as supplied, with
existing configuration 1, not added labels/prompts. All six evaluation questions
fit in one request. No answer-generation API is called.

[Question utilities](question-search.ts) validate inputs/results and build a fixed
typed function call. CLI scripts privately load local configuration, require the
documented development project, validate retained sources/artifacts, and check
hosted readiness before spending. The temporary CLI process removes an inherited
OpenAI key override before loading the existing local-file key, without reading or
displaying its value or changing saved settings. Completed question embeddings
are cached separately under ignored `data/retrieval/queries-<fingerprint>.json`.
Exclusive file reservation prevents concurrent/repeated charges; incomplete or
invalid caches fail without retry/overwrite. Never rerun the passage-embedding job.

The [search function](../../../../database/migrations/20261208050000_sample_search.sql)
is STABLE SECURITY INVOKER with an empty search path and explicit schemas. It
checks dimensions/nonzero norm, configuration IDs 1/2, source enum, limit and
similarity bounds. Exact cosine scan, active/non-null/configuration/source filters,
ascending chunk-ID tie-breaking; it now searches the complete current corpus of
2,299 chunks. No vector is returned. Only service_role gets EXECUTE; existing RLS
and browser table denials remain.

## Full-corpus application retrieval

The Next.js chat route calls the restricted hosted function; it does not load all
database rows or expose a database client to the browser. Hosted results are
validated for exact row shape, allowed source type, metadata, uniqueness and
ordering, then resolved only against the pinned source map. The original Moroni 7
PDF parser remains authoritative for that existing record; the other 238 chapter
IDs map to the official Book of Mormon source artifact whose SHA-256 is fixed in
the parser registry. A mismatch fails retrieval rather than yielding an
unverified citation.

`SUPABASE_SERVICE_ROLE_KEY` must be set in ignored `frontend/.env.local`; keep it
server-only and never use a `NEXT_PUBLIC_` prefix. The key is currently absent in
this checkout, so direct SQL/CLI search is verified but app-route retrieval cannot
be smoke-tested until local configuration. Exact cached question vectors avoid a
new embedding call; genuinely new questions, answer generation and citation
screening can incur provider charges.
No table/entity changes, new policies, definer bypass, source import or row writes.

The CLI uses the existing authenticated Supabase administrative SQL transport,
then `SET LOCAL ROLE service_role` inside a read-only transaction for searches.
Vector/enum/number inputs are checked before SQL construction; no question text
or arbitrary SQL is interpolated. This CLI has no bind interface; the database
function has typed parameters. Payloads use private temporary files removed after
execution, not command-line strings or logs. Hosted ranks/metadata/scores must
agree with the retained local baseline before local passage/hash resolution.
This is a development CLI transport, **not an application HTTP route or production
credential strategy**. A later app integration should use a server-only restricted
client calling the same function, never ship CLI/admin access to a browser.

## Initial live evaluation (2026-12-07)

[Questions and expectations](evaluation-cases.mjs) were fixed from reviewed source
text before live vectors/rankings; expected units and top-three limit were not
changed after observing results. One OpenAI request embedded six questions, using
76 provider-reported tokens. All returned passages resolved with valid hashes and
citation URLs; hosted search matched the local exact baseline.

| Case | Expected supporting units in top three | Observed |
| --- | --- | --- |
| Definition of charity | Moroni 7:47 | Found; 46–48 ranked first |
| Becoming filled with charity | Moroni 7:48 | Found; 46–48 ranked first |
| Joy amid sorrow | Speech paragraph 43 | Found; 43–47 ranked first |
| Suffering versus broken promises | Speech paragraph 34 | Found; 32–34 ranked first |
| Christ changing my heart, both sources | Moroni 7:48 AND speech paragraph 76 | **Miss:** speech 72–76 ranked first; no Moroni match in top three |
| Sourdough baking temperature | No supporting passage in corpus | Low-score candidates still returned; **no automatic abstention** |

Result: **4/5 positive cases**, with the unsupported control reported separately,
not counted as a pass. Evaluation exits nonzero if an expected positive is missed.
The cross-source expectation is intentionally stricter than finding one relevant
passage. It remains a visible source-coverage limitation, not a failed transport or
a silently weakened test. The unrelated control's leading cosine was about 0.084;
one negative example cannot establish a safe universal relevance cutoff.

Local disposable PostgreSQL checks cover synthetic known ordering/scores, tie
handling, invalid inputs, service/browser grants and RLS, plus 148 real-vector
comparisons (37 vectors across four source selections). Hosted read-only audit
verified exact migration history, permissions and unchanged pre/post row hashes.

## Frozen, bounded evaluation harness (2026-12-07)

[Draft labels](evaluation-set.mjs) contain 20 questions: ten answerable, five
gospel-related but insufficiently supported by these two sources, and five
unrelated. The development/held-out split is ten each. Development contains all
six previously seen questions (NEVER held-out), plus two gospel negatives and two
unrelated negatives. Held-out contains five positives, three gospel negatives and
two unrelated negatives. Both complete retained texts were checked before new
searches; negative rationales distinguish missing requested details from merely
finding related words. Labels are agent-authored drafts, **student Review: TODO**,
not independently certified. No source excerpts are committed.

Version `bounded-v1-draft` is frozen by the [set lock](evaluation-set.lock.json)
before new results. Its SHA-256 fingerprint is
`926d43891b5934db5c8b6e09617d12fe96f45c7246220d9e1a7d04baa074fd92`.
The lock hashes the fully evaluated label object, including imported original
expectations, split, filters, top-K, provenance and corpus hashes. Any later label
correction needs a reviewed version/lock update and invalidates comparisons with
the old workload. Never adjust labels to hide a miss. The original six-case CLI
and its expectations remain unchanged.

From `frontend`:

```powershell
# Plan only; no source/configuration/API/database access; prints candidate hash.
npm run sample:evaluate
# Repeat development baseline, using completed query caches only (no paid calls):
npm run sample:evaluate -- --run --split development --transport local
# Optional read-only hosted baseline with local metadata/rank parity checks:
npm run sample:evaluate -- --run --split development --transport hosted
```

Only if genuinely new, authorized questions lack vectors, append `--embed-new`.
The harness indexes completed cache batches by EXACT question string, so changing
grouping does not re-embed the original six. It checks all cache entries before
spending and reserves a new batch exclusively; empty, malformed, conflicting or
incompatible caches stop execution with no automatic retry/overwrite. A failed
reservation requires investigation, not deletion followed by a blind paid rerun.
No new passage embeddings, source fetching, database/schema writes or generated
answers occur. Queries use the unchanged OpenAI configuration 1. Completed
reports and query vectors stay under ignored local `data/retrieval/` storage.

**Held-out is not part of development. No held-out vectors or rankings have been
generated or inspected in this task.** Freeze the candidate implementation first.
Only then explicitly select `--split held-out` and pass `--frozen-candidate` with
the exact candidate hash printed by the plan command (plus `--embed-new` if that
one-time embedding is needed). Acknowledging a hash is a procedural freeze, not
a security barrier; do not use held-out feedback for iterative tuning. A later
candidate needs its own implementation/approach ID; do not relabel the baseline
as an improvement. No second ranking approach is implemented here.

[Evaluation engine](evaluation.mjs) injects search and verified passage resolution.
`evaluateApproaches` gives every supplied approach the same deeply frozen cases,
vectors, source filters and top-K. Its workload hash includes all of those plus
label/corpus/configuration provenance; compare approaches ONLY when workload hashes
match. Approach identity, implementation hash and transport are reported separately.
An improvement must change meaningful selection/ranking, not retrieve extra
candidates then sort by the same cosine again. Local mode uses the existing exact
baseline, casting stored/query vectors to pgvector float32 representation. It is
labeled local, not a fresh hosted measurement. Hosted mode is explicitly read-only.

### Metric meaning and status

- **Known useful support at three:** answerable questions with any listed useful
  support. Sparse reference labels are not an exhaustive relevance judgment; a
  miss does NOT prove every returned passage irrelevant.
- **Complete support at three:** all required support groups found. A group is
  satisfied by ANY listed alternative; all groups are required for strict
  coverage. The cross-source legacy case still requires BOTH original sources.
- **Support-group recall at three:** total groups hit / total required groups
  (micro-averaged). This is labeled-group coverage, not recall over all relevant
  passages in the corpus, and does not double-count alternatives.
- **Negative handling:** explicit abstentions / negative cases, overall and per
  gospel/unrelated category. Baseline always returns the `candidates` decision,
  even with no matches; it has NO rejection policy. Negative cases therefore
  honestly fail. This measures retrieval policy, not answers that were never made.
- **Mistaken rejection:** explicit abstentions / answerable cases. Empty output
  without an abstention is separately counted as empty and missed support.
- **Integrity:** every returned match must resolve exact text, boundaries,
  metadata, versions and content hash; citation utilities validate/build verse
  or heading URLs. This checks construction and retained content, NOT live link
  navigation/highlighting. Integrity failures are execution errors, not quality
  scores or an opportunity to drop a bad passage silently.
- **Passage relevance/usefulness:** each returned passage has a pending manual
  grade (`null`, Review TODO): 0 not useful, 1 partial/background, 2 direct support.
  Manual precision is explicitly unavailable until such labels are reviewed.
  Sparse automatic support hits are NOT reported as precision or confidence.
  Cosine scores are never probabilities.

Exit **0** means completed with all declared automatic quality checks passing;
**1** means completed with expected quality failures; **2** means execution failed
and quality was not scored. All current draft-label results remain provisional,
including a future automatic pass. Runtime reports contain metadata/locators,
hashes and citations, never passage text or vector payloads. `npm test` includes
synthetic known metrics for alternatives, partial/empty support, negative cases,
false rejection, immutable comparison inputs, integrity errors, cache regrouping,
failed-reservation preservation, set locking and the explicit held-out gate.

### Provisional development baseline

One authorized new request (52 provider-reported tokens) embedded only four new development questions; the six
old question vectors were reused. A subsequent cached repeat embedded zero and
had identical workload hash
`55d7a4483f8b36279aaf36e35b671f2cbec9c7f7963e858d18edb1ccfc1456ae`.
Both runs used `baseline-exact-v1`, `validated-local-exact-float32`, both original
publications/37 chunks, fixed per-case filters and top three. No hosted request was
needed for these development measurements.

| Automatic measure | Provisional result |
| --- | --- |
| Any listed useful support, positives | 5/5 |
| Complete required support, positives | 4/5 |
| Required support groups found | 5/6 |
| Correct rejection, gospel negatives | 0/2 |
| Correct rejection, unrelated negatives | 0/3 |
| Mistaken rejection, positives | 0/5 |
| Exact retained passage/hash/citation construction | 30/30 |
| Manual passage precision | Not reviewed; unavailable |

The unchanged cross-source miss remains visible: the speech is useful, but Moroni
46-48 is absent from the top three. Returning candidates for all five negatives
is another visible failure. The completed baseline exits **1**, not an execution
error and not a passing quality gate. Held-out quality remains **unknown**.

## Next slice

Review draft labels and development passage usefulness, then separately authorize
a meaningful ranking/abstention candidate using development data only. Freeze it
before explicit held-out evaluation. Do not force both sources into every result.
Add an evidence-based abstention policy before generation. Neighbor
expansion/overlap merging, keyword/hybrid search, production source resolution,
generated answers and UI integration remain unimplemented.

Primary implementation references: [pgvector cosine/exact search](https://github.com/pgvector/pgvector#querying)
and [Supabase function security/privileges](https://supabase.com/docs/guides/database/functions).

