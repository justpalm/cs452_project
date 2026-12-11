# Study Resources

## Current status

- Active source set: Bible Dictionary, Guide to the Scriptures, and Joseph Smith
  Translation (JST), stored as one **Study Resources** publication. Maps/photos,
  captions, Topical Guide, indexes, and other sections are excluded. No
  cross-reference destinations are fetched.
- **2,342 entries / 10,181 source units / 6,165 chunks / 511,443 exact input
  tokens.** Every chunk repeats section + entry title + heading context, contains
  at most two whole paragraph-like units, and preserves real anchors. Table rows
  remain standalone.
- Counts: Bible Dictionary 1,275 pages / 1,885 chunks; Guide to the Scriptures
  958 / 3,800; JST 109 / 480. Processing IDs: parser 9, chunker 7, embedding
  configuration 7 (`text-embedding-3-small`, 1,536 dimensions).
- All 6,165 new vectors are saved in 62 validated batches; no old input was an
  exact text match. Estimated new embedding cost: **$0.01022886 USD** at
  $0.02/million input tokens. Keep the prior 14,499 chunk vectors and all
  checkpoints locally for rollback; do not repeat successful requests.
- The development database now has **7 publications / 20,739 active chunks**.
  Study Resources has only the 6,165 v7 chunks. The old 14,499 chunk rows were
  removed after replacement verification; three dependent citation links in one
  saved message were also removed at the user's direction. The message and its
  answer remain; the other 15 citation rows remain. Scripture/BYU fingerprints
  are unchanged.
- Hosted self-vector searches for `bd/faith` and `gs/faith` each returned their
  exact new chunk (similarity 1) and resolved to their verified `beta` citation
  anchors. This validates stored vectors, filters, and source resolution, not
  natural-language retrieval after re-chunking or answer generation. The earlier
  natural-language “What is faith?” retrieval succeeded after the `www` filter fix.

## Entry workflow

From `frontend/`; use the retained snapshots only:

```powershell
npm run study:entries:prepare
npm run study:entries:prepare:test
npm run study:entries:runner:test
npm run study:entries:embed:check
npm run study:entries:embed -- --max-tokens 511443
npm run study:entries:store:check
npm run study:entries:store -- --import
npm run study:entries:store:verify
npm run study:entries:prune -- --run  # One-time guarded removal after verification.
npm run study:entries:verify
```

The embedding runner loads credentials only at runtime from ignored
`frontend/.env.local` (or `GOSPEL_ENV_FILE`), never displays keys, and retains
uncertain `.pending` reservations to prevent automatic retries. The import is
additive and conflict-safe; the separate prune checks row/citation IDs, scope,
counts, and unrelated-corpus fingerprints in one transaction. Imports do not run
at app startup or per question. The app searches stored vectors and resolves
text from the hash-pinned local catalogue.

## Current coverage

| Active section | Pages | Stored chunks |
| --- | ---: | ---: |
| Bible Dictionary | 1,275 | 1,885 |
| Guide to the Scriptures | 958 | 3,800 |
| Joseph Smith Translation | 109 | 480 |

Excluded from the active database: Topical Guide (3,513 pages), Triple
Combination index (3,060), Book of Mormon reference guide (1), Holy Bible
reference guide (1), Bible chronology (3), Harmony of the Gospels (9), and
Abbreviations (1). These total 6,588 pages. Maps/photos and captions were never
part of the imported inventory.

Seventeen nested JST indexes were verified and removed from the original direct
inventory. The original full collection had 8,930 leaves; 2,342 are retained.
An independent raw-index-link comparison found zero missing or unexpected paths.
Inventory SHA-256:
`ff13454673560403ebe9f36a5380270f6e306a06bcebd0c37f998f3aa435ec7e`.
Source HTML snapshots have URL/hash/acquisition-time receipts; replay is offline.

## Preparation and storage contracts

- Extract article body text, introductory notes and source headings. Preserve
  linked words and meaningful Unicode; omit annotation markers and visual assets.
- Each entry is one `book`/`chapter` locator (section slug + entry ordinal).
  Chunks repeat the section title, entry title, and heading context; include at
  most two whole paragraph-like units; preserve short tails, anchors, and units.
  Table rows are standalone chunks with source column context. No splitting,
  overlap, truncation, or combining across headings; reject inputs above 8,000
  tokens.
- Stored processing IDs: **parser 9, chunker 7, embedding configuration 7**;
  `text-embedding-3-small`, 1,536 dimensions. Old v6 checkpoints remain local
  for rollback, but only v7 chunks remain active in the database.
- The live publication row uses the canonical `www` URL; source-page citations
  retain their verified `beta` URLs. Migration
  `20261210050000_study_resource_entry_chunks.sql` aligns the source trigger,
  permits v7, and preserves the 20-second search timeout.
- One `church_publication`, not a Standard Work. Reuse existing `book`/`chapter`
  columns as frozen section/entry locators; these are not scripture chapters or
  verse numbers. The pinned inventory fixes their assignment; citation URLs come
  from verified page paths and actual source anchors. No passage-text or duplicate
  display columns added.
- Deterministic IDs and the first retained snapshot timestamp identify records.
  Insert-only transactions compare exact typed records/vectors, accept exact
  repeats and reject conflicts. After exact replacement verification, only old
  Study Resources v6 chunks and their three dependent citation links were
  removed. The publication, scripture/BYU rows, other citation rows, and retained
  local snapshots/checkpoints remain unchanged.
- Preserve RLS/browser denials. The server-only search RPC filters selected
  publication URLs before ranking/limits. Study Resources is a separate selector;
  the legacy scripture category still selects only the five Standard Works.
- Resolved text and citation evidence must match stored hashes and retained units.
  No neighboring-context expansion across Study Resources chunks. The UI labels
  these sources as Study Resources, not BYU speeches or scripture verses.

## Retained local artifacts

All corpus text and embeddings stay ignored under `data/`:

- `sources/study-resources-v1/`: immutable HTML/receipts; original inspection.
- `imports/study-resources-v1/catalogue.json`: retained legacy text/catalogue for
  rollback and exact old-vector validation.
- `embeddings/study-resources-semantic-v4/`: original 145 paid vector batches;
  these files were not overwritten or deleted.
- `preparations/study-resources-entry-v1/`: validated new page chunks and audit.
- `imports/study-resources-entry-v1/`: new catalogue, baseline, batch receipts,
  additive verification, and prune verification.
- `embeddings/study-resources-entry-v1/`: immutable v7 plan and 62 validated
  real-vector checkpoints.

## Verification and remaining limits

The full frontend suite passes (142 tests); TypeScript typecheck and targeted
ESLint pass. The import verified all 6,165 vectors and exact section totals before
pruning. The prune transaction verified 6,165 remaining v7 chunks, zero v6 or
out-of-scope chunks, 15 remaining citation rows, and unchanged fingerprints for
the other six publications / 14,574 chunks. Faith-entry hosted self-searches
resolved both sections to actual source anchors.

Not verified: a fresh natural-language question embedding against the new index,
generated answers, or broad retrieval/citation quality. The existing successful
“What is faith?” question embedding was not repeated, and no answer generation
was run. Student review remains TODO. Runtime catalogue/source artifacts must
remain available; do not commit source corpora, vectors or environment files.
