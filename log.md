Here is the beginning of my report log for my final project!

## 2026-12-02
**Hours worked:** 1.75
- Investigated URL-based scripture and paragraph references as a way to link to source material without storing duplicate copies of the original text.
- Compared embedding storage requirements with the size of the Gospel Library content collection and considered the database-storage trade-offs of storing references instead of full text.
- Reviewed Church content-access and web-scraping considerations, and identified the Standard Works, BYU speeches, and other sources as potential datasets for prototyping while seeking permission for Gospel Library content.
- Started to work on the ERD diagram, which I am saving on LucidChart. From there we will build out the architecture and find out what can and should work.

## 2026-12-03
**Hours worked:** 2.75 hours
- Investigated deterministic scripture URL generation and explored linking directly to general conference talks and BYU Speeches.
- Refined the MVP development roadmap into six milestones, separating infrastructure, UI, data ingestion, retrieval, AI integration, and evaluation.
- Identified outstanding architectural decisions involving passage chunking, embedding models, runtime text retrieval, and content permissions.
- Built out repo architecture. Decided ultimately that BYU speeches and scriptures will be the move. Deterministically building the urls will be better from local pdfs
- Church is still strict abuot scrapping. Consulted old embeddings and think they won't be helpful. I do have the raw text though, could possibly get paragraphs out of it, but need to check that
- ERD seems to be done. Supabase is setup and integration should be ready with that.
- BYU Speeches should be deterministic enough too.

## 2026-12-04
**Hours worked:** [1.75]
- Enabled pgvector in Supabase and verified communication between the browser, Next.js server, and PostgreSQL database. Added database health checks and confirmed lint, type checking, production build, and vector tests passed.
- Refined the Lucidchart ERD’s publication, content-chunk, and message fields; removed redundant chunk metadata and clarified scripture and speech passage references.
- Documented integer identifiers and shared registries for parsing, chunking, and embedding configurations, leaving exact strategies and model selection pending. Updated setup documentation and installed a reusable daily project logger skill.
- Documented the decision to use positive integer identifiers for parsing, chunking, and embedding configurations, with immutable shared definitions and rules for rejecting unknown identifiers and matching query embeddings.
- Added separate strategy registry tables with unassigned placeholders and candidate scripture/speech grouping rules; model selection, exact extraction rules, and schema implementation remain pending.

### Second Session
**Hours worked:** [1.5]
- Planned Milestone 3 using English scriptures and BYU Speeches, selecting the Book of Mormon and speeches from calendar years 2024-2026 as the preliminary dataset, with Moroni 7 and Dieter F. Uchtdorf's April 15, 2025 devotional as the first examples.
- Refined reference-only database storage: resolve scripture text from local PDFs, generate Church citation URLs from structured references, and retain verified BYU speech URLs with paragraph locators. Selected three-verse groups and paragraph pairs restarting at section headings; exact extraction rules, embedding configuration, and permission evidence remain pending.
- Saved hash-verified scripture PDF copies in ignored local storage and prepared highlighted review previews: 16 three-verse groups covering Moroni 7, including page-spanning verses, and 40 candidate groups covering 78 speech paragraphs with attached lists. No embeddings were generated or database changes made.


2026-12-05
**Hours worked:** [3 Hours]
- Implemented reusable, network-free Book of Mormon citation URLs with book/chapter and supplied verse-bound validation, plus BYU speech text-fragment links with section/full-speech alternatives in the interface worktree. Citation construction does not yet parse sources or resolve passage text.
- Recorded passing results for all nine citation tests, the offline example command, lint, type checking, and production build in the interface worktree's progress and attribution records; no new live browser checks were performed for this step.
- Refined ingestion planning around three-verse scripture groups, BYU paragraph groups accumulating at least 800 cleaned characters and restarting at headings, and retrieval-time context expansion. Parsing, embeddings, application schema, and content-permission verification remain pending.

## 2026-12-08
**Hours worked:** [5.5 hours]

Summary of the December 7 work session, recorded after midnight on December 8 from available project chats and repository records.

- Completed the offline embedding pipeline, resolved an inherited API-key configuration issue, and generated the original 37 sample embeddings. Imported two publications into Supabase with ERD-aligned tables, restricted access, and repeat-import safeguards; storage validation passed 45 Node tests, nine parser tests, and local/hosted database checks.
- Built cosine passage retrieval, source filters, hash-verified text resolution, and restricted hosted question search. Added a 20-question evaluation harness with ten held-out questions kept untouched; the development baseline found complete support for 4/5 answerable questions but rejected none of five unsupported questions. Implemented a grounded chat prototype with hybrid ranking, neighboring context, insufficient-evidence handling, browser-local history, and linked citations; broader retrieval quality remains unverified.
- Expanded ingestion and application retrieval to the full Book of Mormon plus the retained Uchtdorf speech, verifying 240 publications and 2,299 chunks after resumable imports. Added exact-range citation screening and fixes for split response metadata and missing citation markers. Latest reported checks passed 75 Node tests, type checking, and production build; lint had no errors and four warnings. The latest citation fixes still need live confirmation, and held-out evaluation and student review remain pending.

### Second Session
**Hours worked:** [3.5]

- Continued the process of uploading the rest of the Standard Works: the Old Testament, New Testament, Doctrine and Covenants with Official Declarations, and Pearl of Great Price. Collection and offline preparation are complete; embedding generation, database upload, and retrieval verification for this expansion remain pending in the latest project records.
- Collected and validated 1,348 source pages and refined the preparation plan to 12,275 chunks covering 35,391 numbered verses and 71 searchable prose paragraphs. Excluded 28 signature, closing, and publication-label paragraphs while preserving substantive declarations, the Cowdery account, and facsimile explanations; retained original artifacts unchanged.
- Established a reusable source-import workflow and documented the expansion plan. Latest recorded validation passed 83 Node tests, type checking, and production build; full-repository lint remains blocked by an existing chat-workspace apostrophe error and four script warnings. Student review remains pending.

## 2026-12-10

**Hours worked:** [4.25]

Summary of previously unlogged December 9-10 work, based on the separate Codex and Gemini attribution records and repository history. Validation results below are recorded results, not checks rerun for this log update.

### Codex

- Completed the remaining Standard Works import using 12,275 saved embeddings, bringing Supabase to six publications and 14,574 active chunks. Verified existing data preservation, citation resolution, and seven saved-vector retrieval probes; no passage re-embedding was needed.
- Fixed local API-key precedence and verified a generated answer with D&C/BYU citations. Added individual Standard Works filters and removed citation markers from answer prose while preserving clickable source cards; all six source-filter probes passed.
- Refined the reusable import workflow. Latest recorded application checks passed build, type checking, and lint with four existing warnings; 98/99 Node tests passed, with the remaining failure caused by a saved absolute PDF path differing between worktrees. Broader answer-quality evaluation and student review remain pending.

### Antigravity (Gemini)

- Added Supabase email/password authentication, protected routes, and owner-isolated database tables. Replaced browser-local chat history with account-backed conversations and citations, including rename/delete controls; recorded database checks passed ownership isolation and access restrictions.
- Added six persistent color themes, a sticky conversation header, compact source toggles, starter prompts, and a client/server 500-character question limit. Recorded browser checks confirmed the prompt counter, source toggles, and workspace layout updates.
- Added a six-step first-login tutorial with Help replay, per-user completion storage, reduced-motion support, and Book of Mormon-only default selection. Latest recorded checks passed build, type checking, and lint with four existing warnings; 104/105 tests passed, with one missing-local-sample failure. These features were merged into main; student review remains pending.

## 2026-12-11

**Hours worked:** [Add hours]

Summary of previously unlogged December 10-11 work from this session and repository records; validation results are recorded checks, not a fresh live evaluation.

- Rebuilt Study Resources around 2,342 Bible Dictionary, Guide to the Scriptures, and Joseph Smith Translation entries in 6,165 chunks, with at most two whole paragraph-like units per chunk. Verified the replacement import and Faith-entry anchor resolution, removed superseded chunks, and preserved rollback snapshots and paid vectors.
- Improved citation cards with specific collection/entry names and one card per study entry or scripture chapter, retaining separate supporting passage links. Changed additional-source browsing to reveal grouped results from the original search without regenerating the answer or repeating paid calls; already-shown entries are excluded.
- Increased initial answer evidence from three ranked passages to four while preserving the existing source-coverage rule. Latest checks passed 149 offline tests, type checking, and production build; lint passed with four existing warnings. Fresh live answer-quality evaluation and student review remain pending.
