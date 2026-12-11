## Project background

ChatGPT project:
https://chatgpt.com/g/g-p-6b0df6c1b48c8191bdb2de51c9080a28-gospel-library-app/project

This contains background discussions, requirements, and design decisions
for the Gospel Library App. Consult it when relevant using an authenticated
browser. If access is unavailable, ask me for the relevant conversation.

## Users Wishes

Please please please focus on token saving. I want instructions, code and output to be percise and not verbose. if I need more explanation, I will say so. Be elegant in design, always think about good structure and architecture when building code. But please just use as few words and tokens as possible.


## Current source scope

On 2026-12-10 the user requested the linked Study Helps collection as one
publication named **Study Resources**. This expands the earlier scope below
for that collection only, not cross-reference destinations. The active database
now retains only Bible Dictionary, Guide to the Scriptures, and JST: 2,342
entries / 6,165 chunks (parser 9, chunker 7, embedding configuration 7). Each
chunk repeats entry context and contains at most two whole paragraph-like units;
table rows remain standalone. The canonical `www` publication filter is used,
while citations retain verified `beta` URLs.

The old 14,499 database chunks and three dependent citation links were removed
after replacement verification. Keep the old source snapshots and paid vectors
under ignored local `data/` for rollback. Scripture/BYU data is untouched. Hosted
Faith-entry self-search and anchor resolution pass; the new index has not been
retested with a fresh natural-language question embedding or answer generation.
See [Study Resources status and workflow](./docs/study-resources.md).

Maps and photographs, including captions, remain excluded. The bounded rebuild,
real embeddings, import, verification, and removal of old Study Resources rows
were explicitly authorized. Preserve all paid checkpoints; do not fetch
cross-reference destinations or repeat successful calls.

Except for the explicitly authorized Study Resources collection described above,
the project's source corpus is limited to scriptures (the Standard Works) and
BYU Speeches, as confirmed by the user on 2026-12-03. Use this scope for
ingestion, retrieval, generation context, and source filters. General Conference,
Church manuals, and other collections mentioned in earlier discussions are
outside the current scope. See the user's confirmed authorization below for
current source processing; do not infer authorization for new sources from a
citation URL.

## AI collaboration

### All new material imports

Use the `import-source-material` skill for **every new material import**, not only
scriptures. It is installed in the user's Codex skills directory. Reuse its
collection -> validation -> preparation -> embedding -> persistence -> retrieval
workflow, adapting source-specific parsing and grouping rather than imposing
scripture rules on other materials. Maintain it as imports establish new lessons.
Follow existing authorization boundaries; the skill does not expand source scope
or make an unimplemented adapter a working importer.

### Confirmed authorization (2026-12-05)

On 2026-12-09 the user approved the reviewed whole-work D&C/PGP/OT/NT layout
and authorized its Supabase import and verification using completed embeddings.
Use null stored anchors for numbered verses; retain verified anchors for prose.
Reuse existing vectors, pinned sources and deterministic importer/checks. This
does not authorize new source collection or repeated paid embedding runs.

The user confirmed that course AI use and source-processing permissions are
granted for this project. Do not repeatedly ask for the course AI-use policy or
reconfirm these permissions for the authorized work. This is the user's
attestation, not an independently reviewed license or permission inferred from
possession of a PDF or a citation URL. Preserve attribution and student review.
The current Moroni 7 sample task authorizes local PDF extraction and chunking;
embedding generation, paid API calls, database writes/schema changes and network
source ingestion remain outside that task. Do not read secrets to verify setup.

The user subsequently requested the same bounded sample for Dieter F. Uchtdorf's
2025-04-15 BYU speech, *Joyfully Receive the Unexpected Messiah*. That request
authorizes fetching that one public speech without credentials and preparing its
local paragraph/chunk sample. It does not authorize a broader crawl, embeddings,
paid calls, database writes or schema changes. Reprocessing the retained snapshot
is offline by default.

On 2026-12-07, after the offline embedding stage passed its checks, the user
explicitly authorized connecting OpenAI and running real embeddings on these same
37 retained sample chunks using the locally configured API key. This permits the
embedding command to load/use the key at runtime without displaying or inspecting
its value. It does not authorize new source ingestion, database writes/schema
changes, retrieval or generation. Keep the null-vector preparation samples intact;
save real outputs separately under ignored local storage. The first live attempt
returned HTTP 401 on its first request; no successful embeddings were obtained and
no automatic retry was made. On the later user-authorized retry on 2026-12-07,
clearing an inherited OPENAI_API_KEY only in the temporary command process allowed
the updated local-file key to work: all 37 real vectors were generated and saved
separately under ignored data/embeddings/sample-openai.json. No secret was inspected
or displayed. Do not repeat the paid run or overwrite that completed artifact.

On 2026-12-07, the user explicitly authorized the bounded Milestone 3 storage
task: review the saved ERD, create publication/chunk tables and access controls,
validate/reuse the completed real embedding artifact, test locally, then apply
and verify two publications and 37 chunks in the configured development Supabase
project. This supersedes earlier database exclusions for this task only. No new
embeddings, sources, retrieval or answer generation are authorized by this task.
Preserve existing work and original preparation/embedding files.

On 2026-12-07, the user authorized the proposed next bounded workflow: embed
questions with the existing OpenAI adapter, add/test/apply a restricted server-only
Supabase search function, and evaluate CLI question-to-passage retrieval on the
same 37 chunks. This permits runtime use of the locally configured key without
inspection/display and the new search-function migration, not re-embedding or
re-importing passages. The initial live evaluation embedded six questions in one
request; preserve/reuse its ignored query cache rather than repeating paid calls.
No new sources, generated answers or chat UI integration are included. Record
retrieval misses honestly; don't infer answerability from a similarity score.

Adapted from Jerod W. Wilkerson's *Best Practices for Programming with AI Agents:
Getting Started with Task Delegation* (October 2026).

- The user's AI-use requirement is to understand what they are building. Do not
  ask for an assignment AI-use level or additional assignment AI-use restrictions.
  Help me understand and explain the work. Explain key choices plainly and
  challenge incorrect assumptions with evidence. Retain the Wilkerson-derived
  scope and technical practices below.
- Keep tasks bounded and reviewable. Read relevant code first, preserve existing
  work, follow project conventions, and ask about consequential unresolved requirements.
  For plan-only or explanation-only requests, do not edit files.
- Prefer simple, secure code. Verify unfamiliar APIs; validate inputs, parameterize
  queries, handle errors, and protect secrets. Avoid unrelated changes.
- Check every requirement and relevant edge case. Base test expectations on
  requirements, not implementation output. Never weaken tests or suppress errors
  to make checks pass; preserve instructor tests.
- Run applicable [README](./README.md) checks. Report changes, actual results,
  and remaining gaps honestly; my personal review remains mine. After two or three
  unsuccessful fixes, reassess the approach. Leave a concise handoff when needed.
- After file-changing tasks, append the date, tool, task, affected files (including
  deletions), and `Review: TODO` to [AI-ATTRIBUTION.md](./AI-ATTRIBUTION.md).
  Never fill in my review. Begin created/changed TypeScript files with
  `// AI-assisted: see AI-ATTRIBUTION.md`; include `[agent-assisted]` when asked to commit.

## Project roadmap and tracking

[Project Roadmap Refinement](https://chatgpt.com/share/e/6b11ae63-1db0-83ea-95da-a65a143c4b37)
contains the development roadmap and the structure for tracking this project.
Consult it when planning work and reviewing progress. The outline below preserves
the structure locally so it remains useful if browser access is unavailable.

### Development milestones

1. **Project foundation:** Establish the repository and folder structure,
   PostgreSQL with pgvector, backend and frontend, environment variables and API
   configuration, and database connectivity. Review the ERD as needed.
   **Done when:** Frontend, backend, and database can communicate.
2. **Build the interface:** Create the ChatGPT-style layout, conversation history
   sidebar, chat input and responses, source/reference cards, filtering controls,
   and mock responses.
   **Done when:** A user can interact with a simulated version of the application.
3. **Data ingestion pipeline:** Select permitted source materials, define passage
   chunking, establish scripture references and URLs, generate embeddings, store
   embeddings and source metadata, and test ingestion on a small dataset.
   **Done when:** Source materials can be processed and indexed consistently.
4. **Search and retrieval:** Implement vector similarity search, PostgreSQL
   full-text search, source filters, hybrid ranking, resolution of references to
   passage text, and retrieval tests against known questions.
   **Done when:** A query returns relevant passages with valid references.
5. **AI integration:** Connect an LLM API, assemble prompts and context, generate
   answers grounded in retrieved passages, associate citations with sources,
   connect responses to the frontend, and support history and follow-up questions.
   **Done when:** A user receives a grounded answer with clickable references.
6. **Evaluation and refinement:** Evaluate retrieval, answer, and citation
   accuracy; improve chunking and ranking; deduplicate sources; measure token
   usage, latency, and costs; handle errors and missing sources; and prepare the
   final demonstration.
   **Done when:** The application consistently produces useful, verifiable answers.

Prioritize one complete question-to-answer workflow with a small permitted
dataset, then expand incrementally. Keep ingestion, retrieval, and answer
generation independently testable. The roadmap suggests beginning with a
permitted Book of Mormon dataset; full-text/hybrid search, advanced filters,
follow-up intelligence, and deduplication can follow the core MVP.

### Progress updates

Use the following structure when recording meaningful progress:

- **Current milestone:** What is actively being built.
- **Completed work:** What has been implemented and verified, including relevant
  validation results.
- **Architectural decisions:** What was chosen and why, with unresolved choices
  clearly identified.
- **Blockers:** What prevents further development.
- **Next steps:** Concrete upcoming tasks in dependency order.

Keep this development roadmap distinct from the daily class project log. Update
progress based on verified work or explicit user reports; do not infer completion
from the roadmap alone. The shared conversation reports the initial ERD complete
and Milestone 1 active; that is historical context, not a verified current status.

### Architectural questions to track

- Reference-based storage versus storing source text, including how passage text
  will be obtained at runtime for LLM context and full-text indexing.
- Passage chunking strategy and embedding model.
- Deterministic scripture citation URLs and verified BYU Speeches URLs and
  passage locators; distinguish citation links from permitted content access.
- Source content permissions before ingestion or expansion.

## Evolving database design (ERD)

### Verified current database layout (2026-12-09)

A scripture PUBLICATIONS row is a whole work/language/edition, **not a chapter**.
Book and chapter belong on CONTENT_CHUNKS. Collection is derived from the work's
canonical source URL; do not restore removed scripture metadata columns on
PUBLICATIONS. Use `search_chunks`, not the retired `search_sample_chunks` RPC.
Migration `20261209010000_publication_works.sql` was recovered from applied
database history; never rerun it against the migrated project. Historical
chapter-based examples/migrations describe the old design, not current storage.
The current corpus remains scriptures and BYU Speeches despite the schema's
additional publication-type capacity. See the current architecture notes.

**Read the repository's [current ERD PDF snapshot](./docs/erd/ERD%20Diagram%20Gospel%20Library%20AI%20%282%29.pdf) first.**
The user confirmed on 2026-12-08 that the ERD currently in this project is correct;
do not ask them to select between old and new ERDs again. Its entity field names
and relationships are the local design reference, including for examples and
sample records. Reconcile implementation differences in the appropriate bounded
implementation task; do not assume a migration has already occurred. Do not
add PDF-page metadata, passage-text columns, duplicated publication fields or
derived display labels to chunk records. See [snapshot notes](./docs/erd/README.md)
for its provenance and later policy decisions that supersede older diagram notes.
Use this export when browser access is unavailable; no repeated login is needed.

[ERD Diagram Gospel Library AI on Lucidchart](https://lucid.app/lucidchart/766fadc5-84b4-46b8-a967-a885f66e4807/edit?viewport_loc=-39%2C-135%2C1593%2C732%2C0_0&invitationId=inv_e2412795-89ea-41aa-b2fc-de21144eba3e)

This is the evolving ERD as the application is built. Consult it when designing
or changing database entities, relationships, schema, and migrations. Track
schema decisions and any discrepancies with the implementation in progress
updates.

### Reference access

Checked on 2026-12-03:

- The shared roadmap conversation was readable in the browser.
- The Lucidchart document is accessible in the authenticated integrated browser;
  the editor and diagram canvas load successfully. Access was confirmed after
  the user signed in. All 12 canvas items, including the six entities and design
  notes, were read on 2026-12-03; the schema remains preliminary.

Use an authenticated browser when needed. If a reference is inaccessible, ask
the user for the relevant conversation or an ERD export rather than guessing
its contents.

## Implementation structure

The selected stack is Next.js App Router with React and TypeScript, Tailwind CSS,
shadcn/ui, Supabase (PostgreSQL, Auth, Storage, pgvector), and Vercel AI SDK.
The full-stack Next.js application lives in `frontend/`; its server logic belongs
in `frontend/src/server/` rather than a separate backend service. Keep route
handlers thin and ingestion, retrieval, and generation independently testable.
Protect server implementation modules with `import "server-only"`.

Use [docs/roadmap.md](./docs/roadmap.md) for current progress and
[docs/decisions.md](./docs/decisions.md) for architecture decisions and unresolved
questions. Follow [README.md](./README.md) for setup and validation commands.
Never commit local environment files, secrets, downloaded corpora, or embeddings.

## Git integration workflow

Use `main` as authoritative. Start new work from current `main`, one active coding
task at a time unless the user requests parallel work. Preserve dirty work before
integrating. Finish implementation tasks with checks, an attributed commit and
local merge into `main`; return the normal checkout to `main`. Push only when
explicitly authorized. Never revive superseded archived runtime/schema contracts.
Keep ignored source snapshots and paid embeddings intact; Git does not sync them.
