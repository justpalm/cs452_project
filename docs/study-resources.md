# Study Resources

## Current status

- English text from the user-requested [Study Helps collection](https://beta.churchofjesuschrist.org/study/scriptures/study-helps?lang=eng), as one **Study Resources** publication.
- Maps and photographs, including their captions, are excluded. Cross-reference destinations are not fetched.
- **8,930 pages / 14,499 chunks / 2,192,828 exact embedding-input tokens**.
- Full preparation audit: zero missing pages, failures, unresolved structures or oversized inputs; maximum 1,722 tokens/chunk.
- All 145 real embedding batches are saved. Estimated standard embedding cost: **$0.04385656 USD**, excluding taxes/billing adjustments. [Model rate](https://developers.openai.com/api/docs/models/text-embedding-3-small): $0.02/million input tokens, checked 2026-12-10.
- **All 14,499 chunks remain stored.** Prior corpus fingerprints are unchanged. Repeat import inserted zero records; ten saved-vector SQL probes passed. The app initially returned no Study Resources because it filtered on a `beta` publication URL while the live row uses the canonical `www` URL. After correcting that filter, a live “What is faith?” retrieval returned both Bible Dictionary and Guide to the Scriptures definitions (plus Topical Guide, since the full collection remains active). This verified retrieval, not answer generation. No passage embeddings were repeated and no database rows were changed. Total database: seven publications / 29,073 chunks, last measured about 264 MB.

## Normal standalone workflow

From `frontend/`; scripts do not require conversational LLM supervision:

```powershell
npm run study:run                                      # Offline check; no keys/network/provider calls.
npm run study:run -- --collect                         # Resume bounded public downloads.
npm run study:run -- --prepare                         # Offline preparation/audit and checks.
npm run study:measure                                 # Exact tokens and cost estimate.
npm run study:run -- --embed --max-tokens 2192828       # Explicit paid stage; reuse saved vectors.
npm run study:store -- --check                         # Offline import preflight.
npm run study:store -- --run                           # Development Supabase migration/import.
npm run study:verify:hosted                            # Verify storage, filters and citations.
```

`--run --max-tokens N` on `study:run` composes collection, preparation and
embeddings; storage remains a separate explicit stage. The budget must cover the
full exact-input plan. It limits tokens, not the provider's dollar invoice.
Credentials load only at runtime from ignored `frontend/.env.local`, or the
optional `GOSPEL_ENV_FILE` override. Never display keys or put service keys in
browser code. Do not repeat paid work: matching checkpoints are reused; a
changed plan, invalid vector, conflicting record or uncertain paid reservation
stops the runner. Investigate `.pending` files; never delete one to force a retry.

Imports are not run at app startup or per question. The app searches stored
vectors and resolves retrieved text from the retained, hash-pinned catalogue.
This is a source-specific runner, not a generic URL importer or scheduled job.

## Coverage

| Section | Content pages |
| --- | ---: |
| Guide to the Scriptures | 958 |
| Topical Guide | 3,513 |
| Bible Dictionary | 1,275 |
| Triple Combination index | 3,060 |
| Book of Mormon reference guide | 1 |
| Holy Bible reference guide | 1 |
| Bible chronology | 3 |
| Harmony of the Gospels | 9 |
| Joseph Smith Translation | 109 |
| Abbreviations | 1 |

Seventeen nested JST indexes were verified and removed from the original direct
inventory. An independent raw-index-link comparison found exactly 8,930 leaves,
with zero missing or unexpected paths. Inventory SHA-256:
`ff13454673560403ebe9f36a5380270f6e306a06bcebd0c37f998f3aa435ec7e`.
Source HTML snapshots have URL/hash/acquisition-time receipts; replay is offline.

## Preparation and storage contracts

- Extract article body text, introductory notes and source headings. Preserve
  linked words and meaningful Unicode; omit annotation markers and visual assets.
- Accumulate whole units toward 800 characters within page/heading/kind boundaries;
  keep short tails. Table rows are separate units with source column context.
  No silent truncation, splitting or overlap; reject inputs above 8,000 tokens.
- Preserve chronology spans and inherited headers in the reviewed full-width
  nested Harmony tables. Responsive copies must match substantive primary text
  before deduplication. Do not turn responsive card labels into source prose.
- Stored processing IDs: **parser 9, chunker 6, embedding configuration 6**;
  `text-embedding-3-small`, 1,536 dimensions. Earlier candidate IDs/artifacts
  remain preserved and were not imported or embedded as part of this run.
- The live publication row uses the canonical `www` URL; source-page citations
  retain their verified `beta` URLs. The already-applied source-validation trigger
  still checks the old `beta` publication URL. Before any future re-import, add a
  reviewed migration to align that trigger; never edit the applied migration.
- One `church_publication`, not a Standard Work. Reuse existing `book`/`chapter`
  columns as frozen section/page catalogue locators: section slug and positive
  page ordinal. These are not scripture chapters or verse numbers. The pinned
  inventory fixes their assignment; citation URLs come from verified page paths
  and actual source anchors. No passage-text or duplicate display columns added.
- Deterministic IDs and the first retained snapshot timestamp identify records.
  Insert-only transactions compare exact typed records/vectors, accept exact
  repeats and reject conflicts. Never update/delete/retire existing corpus rows.
- Preserve RLS/browser denials. The server-only search RPC filters selected
  publication URLs before ranking/limits. Study Resources is a separate selector;
  the legacy scripture category still selects only the five Standard Works.
- Resolved text and citation evidence must match stored hashes and retained units.
  No neighboring-context expansion across Study Resources chunks. The UI labels
  these sources as Study Resources, not BYU speeches or scripture verses.

## Retained local artifacts

All corpus text and embeddings stay ignored under `data/`:

- `sources/study-resources-v1/`: immutable HTML/receipts; original inspection.
- `collections/study-resources-text-v2/`: leaf inventory, coverage audit,
  structured page checkpoints and per-section collection receipts.
- `preparations/study-resources-semantic-v4/`: current unit/chunk candidates,
  full audit and token report. Three rejected nested-table candidates were moved
  with hashes into `rejected-candidates/`; corrected pages passed the full audit.
- `embeddings/study-resources-semantic-v4/`: immutable input plan and 145 validated
  real-vector checkpoints; no successful batches were repeated.
- `imports/study-resources-v1/`: baseline fingerprints, batch receipts, final
  catalogue, manifest, storage receipt and hosted verification receipt.

Earlier preview/semantic-v1/v2/v3 artifacts remain intact. The initial 14-section
inspection included four visual samples; those historical samples are not part
of the active inventory, embeddings or database import. At the user's earlier
pause, 2,305 page checkpoints were retained; the subsequent explicit instruction
resumed full collection, embeddings and development storage/integration.

## Verification and remaining limits

New runner, parser, source-resolution and disposable database checks cover
budgets, no paid retries, checkpoint reuse/conflicts, table topology, source
isolation before limits, insert/no-op/conflict behavior and browser-role denials.
The main suite has one known historical absolute-PDF-path fixture mismatch in a
Git worktree; tests were not weakened to hide it. Student review remains TODO.

Hosted verification must check all counts/versions, previous-corpus fingerprints,
actual no-op repeat, saved-vector retrieval/citations across all ten sections,
and a cached natural-language charity query through isolated/mixed app filters.
These are representative integration checks, not broad relevance/citation
accuracy or generated-answer evaluation. No held-out evaluation or new answer
generation is included. App changes are in this worktree, not a public frontend
deployment. Runtime catalogue/source artifacts must remain available; do not
commit source corpora, vectors or environment files to Git.
