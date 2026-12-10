# D&C, Pearl of Great Price and KJV import

## Imported into Supabase — 2026-12-09

User approved the layout and import. The deterministic additive importer inserted
and verified all 12,275 new chunks using completed vectors, with no new provider
calls. Supabase totals: six publications / 14,574 populated active chunks. Prior
publication/chunk fingerprints match the pre-import baseline exactly.

Numbered verse records use null anchors and new immutable parser ID 6; paragraph
records retain anchors/parser 5. Text, chunk UUIDs, vector inputs and completed
embedding checkpoints are unchanged. The v3 null-vector record preparation is
separate from preserved v2 files, SHA-256
`134f9b3a987b4333fd93d9309cae017f5575a682b5244bba19a523babe151166`.

From `frontend`:

```powershell
npm run scriptures:import -- --check   # Offline source/checkpoint validation
npm run scriptures:import -- --run     # Add missing exact rows; conflicts stop
npm run scriptures:verify:hosted       # Read-only corpus/retrieval verification
```

The importer uses atomic transactions of at most 100 chunks and typed temporary
tables to compare exact stored values, including pgvector's float32 conversion.
No updates, deletes, retirement or re-embedding; repeats insert no duplicate IDs.
It does not call the retirement-capable import RPC. Local PostgreSQL trials cover
no-op repeats, conflicting-row rollback and existing-data preservation. Receipts
and the baseline are under ignored `data/imports/standard-works-v3/`.

Final hosted verification passed all work totals, null verse anchors, retained
paragraph anchors and prior-corpus fingerprints. Seven saved-passage-vector
probes (D&C 121, Moses 1, Genesis 1, John 3, Declaration 2, Facsimile 2 and the
Cowdery account) each returned the target at rank 1; source hashes and citation
links resolved correctly. These are deterministic storage/resolution checks,
not a natural-language relevance or generated-answer evaluation.

The earlier review-pending sections below are historical, not the current status.

## Current status — 2026-12-09

Retrieval uses the live whole-work `search_chunks` RPC. Canonical citations now
cover the Standard Works; non-verse passages use verified paragraph anchors.
All 12,275 real embeddings completed: 1,173,051 provider tokens, 124 retained
checkpoints in `data/embeddings/standard-works-v2/`. No chunks have been imported;
the user requested a data-layout review first. Earlier sections are preparation
history, not a claim that real embeddings remain ungenerated.

### Proposed storage

- Four PUBLICATIONS rows: D&C (1,272 chunks), PGP (233), OT (8,035), NT (2,735).
  Each stores only id/title/type/author/source URL/fetch URL/language/edition/
  speech date/creation time. One row means a whole work, never a chapter.
- Each CONTENT_CHUNKS row stores id, publication FK, book/chapter, inclusive unit
  bounds, original anchors, vector, exact text hash, parser/chunker/embedding
  IDs, creation time and retirement time. No passage-text column or duplicated
  publication fields. Collection is derived from the publication URL.
- `abr-fac` chapter 1–3 identifies facsimile descriptions separately from Abraham
  chapters. Paragraph chunker 3 distinguishes Cowdery/declaration/facsimile prose
  from verse chunker 1. Source anchors, not paragraph ordinals, drive prose links.
- UUIDs are deterministic SHA-256-derived IDs from work identity or source path,
  unit kind and anchor bounds. Old IDs, original source snapshots, preparation
  files and completed older vectors are preserved.
- `data/preparations/standard-works-records-v2.json` contains exact proposed ERD
  rows with null vectors, joined to completed checkpoints by chunk UUID during
  the later import. SHA-256:
  `47b482271e56caf7e88079fac7a0cf0ce5faf15180bd88eb71cc094a6feb393c`.
- Hosted baseline was rechecked: two publications / 2,299 chunks. An additive
  import would produce six publications / 14,574 chunks; those are projections,
  not completed database totals. Do not use the existing retirement-capable
  importer blindly: verify whole-page batches and preserve existing rows.

### Deterministic verification and commands

From `frontend`, `npm run scriptures:embed -- --check` validates every completed
checkpoint without paid calls. `--run` fills only missing unreserved batches;
unresolved `.pending` files stop execution for investigation, not blind retry.
Never delete completed vectors to rerun a paid job.

`npm run scriptures:verify` resolves and builds screened citation links for all
12,275 chunks against pinned text and checks all real checkpoints. It made no
API calls or database writes. `npm run scriptures:database:test` tested migrations,
existing-vector preservation, new-policy search, exact no-op repeat import and
denied browser-role access in disposable local PostgreSQL. Synthetic vectors in
that disposable test are never passed off as real embedding outputs.

All 85 Node tests, typecheck and build passed. Targeted lint passed; full-repo
lint retains the unrelated pre-existing chat-workspace apostrophe error and four
script warnings. Six existing hosted matches resolved successfully through the
new adapter using retained vectors, with no new model calls or data writes.
Hosted retrieval of the new collections and browser answer checks await import.

## Authorized scope and stage

On 2026-12-08 the user requested these three collections, accepted the staged
import workflow, and authorized starting collection and offline preparation.
Facsimiles retain only their published written explanations, not images or
AI-generated image interpretations. Exclude study aids and the JST appendix for
now; both are desired future work. Joseph Smith—Matthew remains included in the
Pearl of Great Price. No additional BYU speeches or Book of Mormon refetches.

The current stage collects public English official Church pages, retains local
snapshots, validates source units and prepares an offline embedding-input plan.
It does not load credentials, call OpenAI, create database records, write to
Supabase, modify the schema, or extend live application retrieval. Present actual
token totals and an embedding-cost estimate before paid execution.

## Inventory

| Collection | Expected source pages | Coverage |
| --- | ---: | --- |
| Doctrine and Covenants | 140 | Sections 1–138 and Official Declarations 1–2 |
| Pearl of Great Price | 19 | Moses 1–8, Abraham 1–5, JS—Matthew, JS—History, Articles of Faith, three facsimiles |
| Old Testament | 929 | All 39 KJV books |
| New Testament | 260 | All 27 KJV books |
| Total | 1,348 | No title pages, editorial introductions, study aids, or JST appendix |

The four collection tables of contents expose all expected chapter links,
including facsimiles and declarations. Discovery compares their deduplicated
same-origin links with explicit canonical book/chapter counts. It fails on missing
or unexpected chapter links rather than recursively following unrelated material.
Repeated navigation links are expected and deduplicated; duplicate verse anchors
inside a source article are an error.

## Commands and retained artifacts

Requires Python with the project's existing `requests` dependency, Node 24 and
installed frontend dependencies. From [frontend](../frontend/):

```powershell
# Public network access only when explicitly requested:
npm run scriptures:collect -- --fetch --inventory
npm run scriptures:collect -- --fetch

# Thereafter, collection replay and preparation are offline by default:
npm run scriptures:collect
npm run scriptures:prepare

# Network-free tests:
npm run scriptures:test
npm test
npm run lint
npm run typecheck
npm run build
```

Ignored local files:

- `data/sources/standard-works-expansion/pages/`: raw UTF-8 source HTML plus
  per-page URL, SHA-256 and fetch-time receipts. Four cached TOCs are retained too.
- `data/sources/standard-works-expansion/manifest.json`: frozen ordered inventory.
- `data/sources/standard-works-expansion/collection.json`: validated source units,
  titles, actual anchors and source hashes, separate from any database entity.
- `data/preparations/standard-works-expansion-v2.json`: current exact chunk text, whole-unit
  boundaries, hashes, anchor links and locally counted token totals. Explicitly
  marked `offline-plan-not-database-records`; no vectors, database IDs, or assigned
  new parser/chunker configuration IDs. The original
  `data/preparations/standard-works-expansion.json` is preserved as a superseded
  pre-exclusion preparation and must not be embedded/imported as the current plan.

The [collector base class](../frontend/scripts/scripture_collection.py) provides
host/path bounds, integrity-checked caching, up to four concurrent requests,
timeouts, progress and failure reporting. `ChurchScriptureCollector` supplies
`discover_pages`, `extract_content` and `get_citation_url`. Other website structures
can extend the same base; this implementation's network boundary intentionally
allows only these authorized scripture paths, not arbitrary URLs.

There are no automatic retries, redirects, cookies from a browser, netrc
credentials or environment-file loading. Rerun `--fetch` after investigating a
reported failure; verified cached pages are reused without network requests.
Offline mode never fills a missing page from the network. Cache mismatches or
incomplete data/receipt pairs fail closed. Investigate the specific named file;
do not delete the entire snapshot to recover. Intentional source refreshes need
a separately versioned snapshot directory and new provenance, not overwrites.

## Extraction and grouping

Require one article, one scripture body, the exact requested canonical URL and
a source document title. Decode response bytes explicitly as UTF-8 rather than
trusting the HTTP client's inferred encoding. Normalize NFC and collapse layout
whitespace; preserve punctuation, apostrophes, italicized biblical words and the
words inside cross-reference links. Strip superscript markers and visible verse
numbers, not the surrounding linked words. Media controls, footnotes, editorial
summaries, Hebrew section labels and presentation ellipses do not enter passage
inputs. Unknown body paragraphs stop collection for investigation.

- **Numbered verses:** require ordered unique `p1`–`pN` anchors and matching visible
  verse numbers. Use the existing three-whole-verse chunking strategy, separated
  by two LF characters, without overlap, truncation or chapter crossing.
- **Official Declarations:** use body paragraphs, including source salutation,
  signatures, dates and the included Woodruff excerpts. Preserve `pN`, `closing1`
  and real section anchors. Three whole paragraphs per draft, restarting at
  section boundaries. These are paragraph ordinals, not invented scripture verses.
- **Facsimiles:** retain `figure1_pN` explanation paragraphs, including final prose
  that is not itself a numbered figure. Require 12, 13 and 7 paragraphs respectively.
  Exclude images, alt text and the generic “Explanation” heading. Three whole
  paragraphs per draft; use their actual HTML anchors, not made-up verse links.
- **Supplemental source prose:** signatures after D&C verses, the Cowdery account
  after JS—History 1:75, and KJV closing notes stay separate from verse groups.
  Require supplemental numbered anchors to follow the last verse without gaps;
  preserve their original anchors while numbering the paragraph stream separately.
  Exclude the exact terminal “The End” furniture.

### Confirmed search exclusions

After reviewing examples, the user accepted excluding signatures, historical Bible
closing notes and publication labels from embeddings/search. Keep the collected
source snapshot unchanged for provenance. The v2 planner excludes the reviewed
HTML anchors for these items, including declaration signatures, office lines and
the letter sign-off. Do not remove substantive declaration passages, facsimile
explanations or the Cowdery account following JS—History 1:75.

The plan records excluded anchors/reasons but not their text as embedding inputs.
Searchable paragraph ordinals are reassigned within each filtered stream; original
HTML anchors stay unchanged, and chunks never join across an excluded span.
Later retained-text resolution must apply this same filter/ordinal policy; do not
interpret filtered paragraph ordinals as original source paragraph/verse numbers.
Register this behavior under its own immutable production policy before import.

The [offline planner](../frontend/src/server/ingestion/scripture-expansion.ts)
reuses shared whole-unit validation, chunk-integrity checks and the local
`cl100k_base` tokenizer. All embedding inputs must be nonempty and at most 8,000
tokens; never truncate or split a source unit to make it fit. The selected provider
settings remain `text-embedding-3-small`, 1,536 dimensions, exact chunk text without
reference labels or URLs. Paragraph grouping still needs its own immutable
production registration; it must not redefine existing verse chunker ID 1.

## Completeness and limits

Check all 1,348 manifest paths, 1,189 Bible chapters, 31,102 KJV verses, Genesis
1:1's opening and Revelation 22:21's ending. Validate full sequential verse
numbering, declaration paragraph bounds and facsimile paragraph counts. The
preparation command replays extraction from every hash-checked HTML snapshot
offline and compares the complete ordered manifest before planning chunks.

These checks are not an independent text-by-text comparison of every verse with
a second edition. Sequential numbering cannot detect a truncated final verse,
and an aggregate verse total cannot independently establish every chapter's
expected last verse. Student source/citation review and a broader independent
chapter-count/text baseline remain relevant before claiming full textual accuracy.

## Before database import

The user's newer ERD export differs from the currently implemented schema: book
and chapter fields have moved to chunks, while existing implementation stores
scripture metadata on publications. The older referenced PDF was already deleted
in the working tree before this task. Preserve those changes; do not silently
restore the old export or migrate the database to match the new one during
collection. The user has now confirmed that the ERD currently in the project is
correct; this settles the design choice. Reconcile record mapping and any required
migration with that confirmed design before import, without asking them to choose
an ERD again. No database changes are included in the skill-recording task.

Register source-specific immutable parser policies and paragraph chunking;
extend citation validation and passage resolution beyond Book of Mormon; prepare
stable IDs and conflict-safe import checks once mapping matches the confirmed ERD.
Reuse existing completed vectors and records. An eventual database import must
verify totals, exact no-op repeats, known-passage retrieval and anchored citations.
Collection and an offline plan do not mean that new materials are searchable.

## Reusable skill for all new imports

The user wants a future invocation such as “here is the URL; import this into the
database.” On 2026-12-08 they explicitly requested that the skill be recorded now
for **all new material imports**, not just these scriptures. `import-source-material`
is now installed in their Codex skills directory, with a general workflow and a
Gospel Library AI routing reference. Continue refining it as later stages are
verified; its existence does not imply every adapter or end-to-end import is done.

- Start with requested source scope and destination, not every link under a URL.
- Inspect representative pages and special cases, then select/extend a collector.
- Freeze inventory; retain resumable hash-checked sources; report failures honestly.
- Keep collection, parsing, chunking, embedding, persistence and retrieval tests
  independently executable. A URL or a skill is not blanket scope authorization.
- Preserve linked source words; distinguish paragraph ordinals from verse or figure
  numbers. Keep exact anchors and stable hashes through later stages.
- Preflight the complete input set before spending, checkpoint completed real
  vectors, and never retry an unknown paid outcome or overwrite completed artifacts.
- Make imports repeat-safe and test real retrieval/citation resolution, not just
  successful inserts. Record unresolved schema/source exceptions explicitly.

The skill is installed; it guides future imports but is not a general Gospel
Library crawler. Repository instructions require it for every new material import.

## Original preparation results — superseded by v2

Collected all 1,348 pages and replayed their extraction offline against raw HTML
receipts and the frozen TOC inventory. All completeness checks described above
passed. Before the user-approved exclusions, the original plan contained:

| Collection | Numbered verses | Separate prose paragraphs | Chunks | Input tokens |
| --- | ---: | ---: | ---: | ---: |
| D&C and Official Declarations | 3,654 | 44 | 1,278 | 138,488 |
| Pearl of Great Price | 635 | 40 | 234 | 34,552 |
| Old Testament | 23,145 | 1 | 8,036 | 774,485 |
| New Testament | 7,957 | 14 | 2,749 | 225,895 |
| Total | 35,391 | 99 | 12,297 | 1,173,420 |

The collection command's `units` summary counts primary units only (35,462),
while this table also includes 28 supplemental prose paragraphs (35,490 units
overall). The OT supplemental paragraph is the source's terminal “The End of the
Prophets*” line, retained as anchored source prose, not a numbered verse. The
longest embedding input is 634 tokens, below the 8,000-token ceiling.

A second complete offline preparation run succeeded with byte-identical outputs
and no network access. Recorded SHA-256 fingerprints for later-stage validation:

- Collected units: `7fba2e71abb4ec71c86c3ba28dc792b5a1838f0c19cf34642e6d0e88de2d762f`.
- Offline plan: `942bd062a7930c06ace8e656c1d2214614113ec3150eba8423034cdd3679e73a`.

At the [official model page's](https://developers.openai.com/api/docs/models/text-embedding-3-small)
listed standard input price of $0.02 per million tokens, checked on 2026-12-08,
the estimated embedding charge is **$0.0234684 USD (about 2.35 cents)**. Formula:
`1,173,420 / 1,000,000 * 0.02`. This is an estimate for embedding these exact inputs
once, not a charge already incurred; it excludes future question/generation calls,
storage costs, taxes and any repeated paid requests. No paid requests were made.

Validation: 14 offline Python tests and 80 Node tests pass; TypeScript checking and
production build pass. Targeted ESLint for all new JS/TS files passes. Full-repo
ESLint remains blocked by a pre-existing unescaped apostrophe in the user's edited
chat workspace, plus four existing script warnings; that file was left untouched.
Student review remains TODO. No database changes or new production registry IDs.

## Current v2 preparation — 2026-12-08

The original source snapshots, collected-unit artifact and original plan remain
unchanged. Offline replay and v2 planning succeeded with these searchable inputs:

| Collection | Searchable prose paragraphs | Excluded paragraphs | Chunks | Input tokens |
| --- | ---: | ---: | ---: | ---: |
| D&C and Official Declarations | 32 | 12 | 1,272 | 138,425 |
| Pearl of Great Price | 39 | 1 | 233 | 34,549 |
| Old Testament | 0 | 1 | 8,035 | 774,477 |
| New Testament | 0 | 14 | 2,735 | 225,600 |
| Total | 71 | 28 | 12,275 | 1,173,051 |

All 35,391 numbered verses remain included. The Cowdery account retains seven
paragraphs and the three facsimiles retain all 32 explanation paragraphs. Maximum
input remains 634 tokens. The standard embedding estimate at the previously
verified $0.02/million rate is $0.02346102, still about 2.35 cents. No paid calls
or database writes have occurred. Current checks: 83 Node tests, TypeScript and
production build passed. Full-repository lint retains the same pre-existing
chat-workspace error and four script warnings. No Python/source collector changes.

Current v2 plan SHA-256:
`953c879935c253eb307c013c6a91df8c4dbce28c91176cd419d89d43290cd45e`.
Verified the source collection and superseded original plan still match their
previously recorded SHA-256 fingerprints exactly.
