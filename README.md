# Gospel Library AI

**Current storage (2026-12-10):** seven publications / 20,739 active chunks,
including **Study Resources** (6,165 chunks from Bible Dictionary, Guide to the
Scriptures, and JST; maps/photos and other sections excluded).
Study Resources chunks repeat their entry context and contain at most two whole
paragraphs; table rows remain standalone. Exact Faith-entry vector searches and
citations resolve for Bible Dictionary and Guide to the Scriptures. A prior
natural-language “What is faith?” search also retrieved definitions after the
canonical `www` publication-filter fix. See [Study Resources](docs/study-resources.md)
for the rebuild, verification, and remaining evaluation limit.

A source-grounded study application limited to the Standard Works, retained BYU
Speeches and the specifically authorized Study Resources collection.

## Branch workflow

`main` is the authoritative integration branch. Start each task from current
`main`; use one active implementation task at a time. Before finishing: run
checks, commit, merge into `main`, and switch the normal checkout back to `main`.
Push when authorized. Old task branches are history, not places to start new work.
Ignored source snapshots, catalogues and paid vectors are local runtime assets;
Git merging does not transfer them. Preserve/verify them separately.

## Stack

- Next.js App Router, React, and TypeScript for the interface and server routes.
- Tailwind CSS and shadcn/ui for interface components.
- Supabase for PostgreSQL, authentication, and storage; pgvector for vector search.
- Vercel AI SDK for future answer generation and streaming.

## Run locally

Use Node.js 24 LTS and npm. From the repository root:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3001. The simulated study workspace and `/api/health` work without
credentials. Add Supabase settings to `.env.local` when connecting a project;
restart the development server after changing environment variables.
`npm run dev` lets Next.js load `OPENAI_API_KEY` from `.env.local` rather than
an inherited host key when that local file exists. This affects only the child
development process; saved/system credentials and production startup are unchanged.
The `/status` page's **Check database connection** button verifies PostgreSQL SQL execution
and known pgvector distances through the Next.js server. It requires the migration
described in [database setup](database/README.md).
`/api/health` checks server liveness only; `/api/health/database` checks database
readiness and returns HTTP 503 when configuration, connectivity, or vector checks fail.

## Grounded chat smoke check

At `/`, select any combination of the five Standard Works and the retained BYU
speech and Study Resources, or keep all seven selected, then try one of:

- Select **Study Resources** and ask “What is faith?”
- "How does Moroni define charity as the pure love of Christ?"
- "Can I experience joy while I am still experiencing sorrow?"
- "How can following Jesus Christ change my heart?"

For an unsupported control, try "What temperature should I use to bake sourdough bread?"
The app should return a clear insufficient-evidence response rather than an answer
invented from general knowledge. Supported answers include screened, clickable
citations to the matched passages. New conversations and history persist in this
browser across refreshes; they are not sent to an account or synced across devices.
Filters affect new requests only. Cancellations, retries and provider/configuration
errors should remain visible in the composer. `/status` retains the foundation health controls.
Answers display clean prose; verified citations remain in the clickable source
cards below each answer, not inline bracketed lists. Existing history uses the
same presentation without rewriting old messages.
For new answers, **Show more sources** reveals three additional cards at a time
from the original ranked search (up to 20 matches), without another search or AI
call. These are labeled separately from verified answer citations. The original
search pool stays in memory for the current page session; reloaded history keeps
verified citations only and does not offer a new search as a fallback.

`npm run search:filters:test` checks publication filtering before ranking in a
disposable Docker PostgreSQL instance, including browser-role access denial.
The work-filter RPC is defined in migration `20261210020000_work_search_filters.sql`;
its six-argument form preserves the original five-argument search callers.

Set `OPENAI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` in ignored
`frontend/.env.local`. Both are used server-side only; never put the service-role
key in browser code or a `NEXT_PUBLIC_*` variable. Full-corpus chat search requires
the service-role key and fails clearly if it is absent; there is no silent fallback
to the old 37-chunk sample. Runtime use never prints credential values.

## Verify

Run these commands from `frontend`:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

`npm start` serves the production build after `npm run build`.

## Citation-link utilities

From `frontend`, run `npm run citations:example` to print the Moroni 7:43-45
and Uchtdorf speech example links without fetching content, credentials, AI calls,
or database writes. `npm test` runs focused offline citation tests using Node 24's
native TypeScript support. The `react-server` condition supports the existing
`server-only` boundary for these server-side commands; it does not disable the
Next.js client-import guard.

Reusable functions live in [citation utilities](frontend/src/server/citations/urls.ts):

The functions remain a compatibility facade over source-specific strategies.
[Citation service](frontend/src/server/citations/service.ts) registers scripture
and BYU strategies; [createCitationService](frontend/src/server/citations/citation-strategy.ts)
accepts additional injected strategies without changing its dispatcher. Each
strategy owns its validation and URL rules. The offline example uses that service.
Extensibility does not itself expand the project's current ingestion corpus.

- `buildScriptureUrl(reference, verseCount)` supports English Book of Mormon
  citations using canonical book codes, chapter bounds and caller-supplied,
  validated chapter verse counts. It rejects reversed or out-of-bounds ranges.
  It does not parse references from prose, fetch the Church site, verify the
  caller's verse count, or yet support the other Standard Works.
- `buildByuCitation(input)` takes a previously verified HTTPS BYU speech URL,
  an optional existing section ID, and optionally one exact paragraph plus
  visible page text held temporarily in memory. A unique whitespace-normalized,
  case-insensitive match produces a percent-encoded text-fragment URL. Missing,
  empty or repeated text uses the section/full-speech alternative instead.
  It returns those alternatives explicitly: browser highlight success cannot
  be detected by this utility. Section IDs must be extracted from the page,
  never generated from our paragraph counts. Tracking queries and old fragments
  are discarded. Links do not establish permission to fetch or embed content.

Text fragments are best-effort browser navigation, not backend passage locators.
Callers must supply ONE actual paragraph (not a multi-paragraph chunk or an LLM
paraphrase), and page text that includes repeated pull quotes when checking for
ambiguity. The utility does not fetch, parse HTML, verify live anchors, persist
text, or automatically try links in a browser. Render external links with
`rel="noopener noreferrer"` when opening new tabs. See the
[Church deep-link guide](https://www.churchofjesuschrist.org/learn/mobile-applications/deep-linking-in-gospel-library?lang=eng)
and [text-fragment syntax and limitations](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment/Text_fragments).

These citation utilities do not implement parsing or ingestion. A separate
[bounded offline Moroni 7 sample](docs/moroni-7-sample.md) now extracts the supplied
local PDF and groups whole verses; run `npm run sample:moroni` and
`npm run sample:check` from `frontend`. Outputs stay under ignored local `data/`.
A [bounded Uchtdorf sample](docs/uchtdorf-sample.md) also parses the retained BYU
HTML snapshot into whole-paragraph groups. Run `npm run sample:uchtdorf` and
`npm run sample:uchtdorf:check` from `frontend`; both operate offline. The initial
storage milestone used only these two retained samples. The Book of Mormon has
since been prepared and added as 238 additional chapter publications, preserving
the original Moroni 7 record and the retained BYU speech.

Both sample commands now use the same [offline ingestion pipeline](frontend/src/server/ingestion/README.md):
source parser -> boundary checks -> injected `ChunkingStrategy` -> chunk checks ->
shared ERD record builder. The coordinator invokes the existing offline Python
extraction adapters; the command files only handle entry-point selection and local
output. The refactor preserves both sample JSON files byte-for-byte. It does not
change the record shapes or add database storage. The subsequent offline embedding
stage now checks exact `cl100k_base` token counts against the existing 8000-token
ceiling. An explicitly injected fake provider exercises indexed 1536-dimensional
response validation in memory only; sample records still contain null embeddings.
`npm test` includes both real offline sample parsers through this rehearsal. No
credential access or paid calls occur in the offline test/preparation commands. See the
[offline rehearsal contract](frontend/src/server/ingestion/README.md#offline-embedding-rehearsal).

The separately opt-in `npm run sample:embed -- --run` command now connects the
selected OpenAI embedding model for these same 37 retained chunks, loading the
local API key only at runtime. Complete real results are saved separately under
ignored local storage, not to a database or over the null-vector samples. The first
live attempts received HTTP 401. A later authorized retry succeeded after clearing
an overriding inherited key only in the temporary command process: 37 real vectors
were saved locally, with 5859 provider-reported input tokens. Do not rerun the paid
command unnecessarily. See [paid sample execution and retry precautions](frontend/src/server/ingestion/README.md#explicit-paid-sample-command).

## Original bounded sample database storage

The original real sample embeddings remain in the configured development Supabase
project: Moroni 7 (16 chunks) and Uchtdorf's speech (21 chunks), 1536 dimensions
each. The source tables preserve exactly the saved ERD fields; no passage text is
stored. RLS and grants deny browser-role reads/writes.

From `frontend`, `npm run sample:store -- --check` validates the retained real
artifact offline; `npm run sample:store:test` tests the migration/import against a
disposable local PostgreSQL/pgvector Docker container. `npm run sample:store -- --run`
explicitly targets the configured development project and verifies an exact repeat
without rewriting records. Conflicting or partial prior batches fail atomically.
Do not regenerate embeddings. See [database setup and security](database/README.md#bounded-sample-storage)
for prerequisites, migrations, access controls and verification SQL.

## Full Book of Mormon chat

The development database now contains 239 Book of Mormon chapter publications
and 2,278 scripture chunks (including the original Moroni 7), plus the retained
Uchtdorf speech: 240 publications and 2,299 chunks total. The 2,262 new chunks use
the already-generated vectors; the final import resumed in two-chapter
transactions and the database totals and full-corpus search were verified. No
embeddings were regenerated, and passage text remains outside the database.

The chat API performs vector search server-side through the restricted
`search_sample_chunks` function, which searches all active compatible chunks in
the database and filters by selected source type. The browser does not download
the corpus or receive database credentials. The server resolves returned IDs
against the locally retained, hash-pinned Book of Mormon text and speech snapshot,
then verifies chunk hashes and builds citations. The available corpus is the
Book of Mormon and one BYU speech—not the other Standard Works or all BYU Speeches.

Set `SUPABASE_SERVICE_ROLE_KEY` in the ignored `frontend/.env.local` for the
server-only search transport. This key is required; do not share it or expose it
with a `NEXT_PUBLIC_` name. In this environment it is not configured, so the chat
API returns a configuration error until you add it locally. Then run the app from
`frontend` with `npm run dev` and open <http://localhost:3001>.

The initial hosted vector search was verified directly against the development
database using a retained Book of Mormon vector (the exact target chunk ranked in
the top 20). Application runtime retrieval still needs a smoke test after the
server key is configured; new interactive questions may also incur OpenAI
embedding and generation charges.

## Offline retrieval baseline

From `frontend`, run `npm run sample:retrieve:check` to verify exact cosine ranking
and passage/hash/citation resolution against the 37 retained vectors without API
calls or database access. [Retrieval modules and checks](frontend/src/server/retrieval/README.md)
accept a supplied compatible query vector, filter active sources, and resolve
matched text from the existing local source adapters. This checks wiring using
saved passage vectors, **not natural-language search quality**. This baseline alone
does not add question embeddings, hosted routes, generation or chat integration.

The subsequent [live CLI workflow](frontend/src/server/retrieval/README.md#live-question-to-passage-cli)
now embeds questions, searches the existing hosted corpus through a restricted
function, and returns verified passages/citations. From `frontend`:

```powershell
npm run sample:search -- --run --question "What is charity?" --source scripture
```

New questions incur an embedding request; completed query vectors are cached
separately under ignored local storage. No passage embeddings are regenerated.
Initial fixed evaluation found expected support for 4/5 positive cases; cross-source
coverage and unsupported-question abstention need refinement before generation.
This is a development CLI, not a chat route or answer generator.

The [bounded evaluation harness](frontend/src/server/retrieval/README.md#frozen-bounded-evaluation-harness-2026-12-07)
now freezes 20 draft questions, ten development/ten held-out. All six previously
seen questions stay in development. From `frontend`, repeat the cached local
development baseline with `npm run sample:evaluate -- --run`; no new paid call is
allowed without `--embed-new`. Expected quality failures exit 1; execution failures
exit 2. Current provisional baseline: complete support 4/5 positives and correct
rejection 0/5 negatives. Held-out rankings remain untouched pending a frozen
candidate; student label/relevance review remains TODO. Ranking is unchanged.

## Ingestion and indexing strategy

The next bounded corpus expansion is [D&C, Pearl of Great Price and the KJV
Bible](docs/scripture-expansion.md). `npm run scriptures:collect -- --fetch`
collects only those sources; `npm run scriptures:prepare` replays validation and
builds an offline chunk/token plan. Neither command embeds text or writes to the
database. The new material is not yet available to chat retrieval.

Design decision recorded on 2026-12-04; bounded preparation and sample storage
now exist. Each chunk retains three
positive integer identifiers:

| Chunk field | What its identifier refers to |
| --- | --- |
| `parser_version` | Source-specific extraction rules, including paragraph counting, headings, footnotes, and text normalization |
| `chunking_version` | Grouping rules, including target size, source boundaries, overlap, and treatment of long units |
| `embedding_model` | An embedding configuration: provider, exact model/revision where available, dimensions, and input preprocessing/settings |

These are application-defined identifiers, not provider model names or database
search indexes. Define each strategy once in a shared registry rather than
repeating its description on every chunk. This section is the documentation
home for that registry alongside the executable
[configuration](frontend/src/server/ingestion/registry.ts). Database lookup tables can
enforce these references later if needed; none have been created or selected
as an implementation requirement.

IDs 1 and 2 are assigned independently in each registry for the bounded Moroni
and Uchtdorf samples below. Assigned definitions are immutable; changes require a
new ID. These IDs do not imply generated embeddings or general source support.

### Parsing strategy registry

| Parser ID | Source | Extraction and unit numbering | Headings/footnotes | Text normalization | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Moroni 7, pinned 2013 English PDF | Unnumbered opening verse plus consecutive 2-48; column-aware, stop at Chapter 8 | Exclude summary/header/footnotes and small cross-reference letters | NFC, whitespace collapse, reviewed lower-case line-wrap dehyphenation; full rules in registry and sample notes | Assigned, sample-specific |
| 2 | Uchtdorf 2025-04-15 retained HTML snapshot | Globally number direct speech-body paragraphs; attach lists to introducing units; exact pinned snapshot | Actual h2 anchors mark sections; omit heading text, recognized footnote markers and terminal copyright footer | NFC and whitespace collapse per paragraph/list item; two LF before attached list and LF between items | Assigned, sample-specific |

### Chunking strategy registry

| Chunking ID | Source | Target grouping | Boundaries and final chunk | Overlap/token handling | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Scriptures | 3 whole verses; two LF separators | Complete chapter; shorter final group retained | No overlap, truncation or splitting; reject oversized embedding inputs before future calls | Assigned; grouping implemented |
| 2 | BYU Speeches | Accumulate whole paragraph units to at least 800 Unicode code points including spaces and two-LF separators | Restart at section headings; shorter section-final chunks retained; lists stay with introducing paragraph | No overlap/splitting/truncation; reject oversized embedding inputs before future calls | Assigned; bounded grouping implemented |

Splitting within a verse or paragraph requires finer locators before use.

Initial retrieval policy: resolve the matching chunk plus one verse (scriptures)
or paragraph (BYU) before and after, staying within its chapter/section and source.
Merge overlapping context ranges; cite only actual supporting units. This context
does not alter stored embeddings. Context expansion remains unimplemented and
does not assign a chunking ID. Embedding configuration 1 has an application ceiling
of 8,000 input tokens and rejects over-limit input rather than truncating it;
token counting/enforcement is required before future API calls and is not yet implemented.

### Embedding configuration registry

| Embedding ID | Provider | Model/revision | Dimensions | Input preprocessing/settings | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | OpenAI | text-embedding-3-small; no pinned provider revision | 1536 | Exact chunk text, no labels/URLs or further normalization; float encoding; 8,000-token application ceiling; reject empty/oversized input, never truncate | Selected configuration; no API caller or token counter implemented |
| 2 | OpenAI | text-embedding-3-small; no pinned provider revision | 1536 | Same provider settings; exact chunker 2 passage input (including attached lists), without headings/URLs; float encoding; 8,000-token ceiling; reject empty/oversized input | Selected BYU configuration; no API caller or token counter implemented |

Selected on 2026-12-05: OpenAI `text-embedding-3-small`, 1536 dimensions.
No embeddings generated; see the [bounded sample](docs/moroni-7-sample.md).

Search configuration: similarity metric and vector-index strategy are TBD.
Fix dimensions in the vector-column definition before migration. Record any
model revision identifier the provider exposes; a local integer alone does not
guarantee that a provider's model alias stays unchanged.

For every assigned identifier, record the complete rules/settings and applicable
source types here or in the future shared configuration. Never redefine or reuse
an identifier: assign a new one when its behavior changes, preserving the old
definition. Different identifiers can exist independently in each of the three
registries. Unknown identifiers must be rejected during ingestion/retrieval.
Query embeddings must use the same embedding configuration as the searched
chunks; matching dimensions alone is insufficient. Changes to extraction or
grouping require rebuilding affected chunks; changes to the embedding
configuration require re-embedding affected text and matching query settings.
Preserve saved citation targets when replacing chunks.

See [architecture decisions](./docs/decisions.md) for rationale and ERD status.

## Repository layout

| Location | Responsibility |
| --- | --- |
| [frontend/](./frontend/) | Full-stack Next.js application, including HTTP routes |
| [frontend/src/app/](./frontend/src/app/) | Pages, layouts, and thin API route handlers |
| [frontend/src/components/](./frontend/src/components/) | Reusable React components, including shadcn/ui |
| [frontend/src/features/](./frontend/src/features/) | Conversation and search interface behavior |
| [frontend/src/lib/](./frontend/src/lib/) | Small shared utilities |
| [frontend/src/server/](./frontend/src/server/) | Server-only database, ingestion, retrieval, and generation code |
| [database/](./database/) | Versioned migrations and development seed guidance |
| [docs/roadmap.md](./docs/roadmap.md) | Current milestone, progress, blockers, and next steps |
| [docs/decisions.md](./docs/decisions.md) | Architecture decisions and unresolved choices |
| [Current ERD export](./docs/erd/ERD%20Diagram%20Gospel%20Library%20AI%20%282%29.pdf) | User-confirmed design; see snapshot notes for implementation differences |
| [AGENTS.md](./AGENTS.md) | Project references and contributor instructions |

> [!NOTE]
> Gemini logs AI-assisted changes only in [AI-ATTRIBUTION-GEMINI.md](./AI-ATTRIBUTION-GEMINI.md) and never edits [AI-ATTRIBUTION.md](./AI-ATTRIBUTION.md).

The main directories and selected files are shown below. Dependencies, build
output, and local environment files are omitted. Ingestion, retrieval and generation
currently contain README guidance for future implementation; interface behavior
lives in `frontend/src/features/chat/`.

```text
gospel_ai/
├── README.md
├── AGENTS.md
├── AI-ATTRIBUTION.md
├── log.md
├── database/
│   ├── README.md
│   ├── migrations/
│   └── seeds/
├── docs/
│   ├── decisions.md
│   ├── project-proposal.md
│   └── roadmap.md
└── frontend/
    ├── package.json
    ├── next.config.ts
    ├── tsconfig.json
    ├── public/
    └── src/
        ├── app/
        │   ├── api/
        │   │   └── health/
        │   │       └── route.ts
        │   ├── globals.css
        │   ├── layout.tsx
        │   └── page.tsx
        ├── components/
        │   ├── health-check.tsx
        │   └── ui/
        │       ├── button.tsx
        │       └── card.tsx
        ├── features/
        ├── lib/
        │   └── utils.ts
        └── server/
            ├── db/
            │   └── client.ts
            ├── generation/
            ├── ingestion/
            └── retrieval/
```

Next.js supplies the backend inside this application. There is no separate
backend service to run. Keep database access and AI calls in `src/server`, with
`server-only` imports protecting implementation modules from client imports.
Add tests alongside the relevant feature when implementing behavior; there is
no empty test suite presented as coverage.

## Current scope

The `/` interface connects to server-side retrieval and grounded answer generation.
Its source filters search the complete Book of Mormon and one retained BYU speech.
The development Supabase database contains 240 publications and 2,299 chunks; the
rest of the Standard Works and the broader BYU Speeches collection are not included.
Source text is resolved from hash-pinned local artifacts and is not stored in the
database. Conversation history is browser-local; authentication and cross-device
history are not implemented. See the [roadmap](./docs/roadmap.md) for current
validation and remaining blockers.

Never commit `.env.local`, database secrets, downloaded content, or generated
embeddings. A Supabase publishable key may be exposed to the browser; database
policies must enforce data access when the schema is introduced. Provider keys
and any Supabase secret key belong only in server-side environment variables.


## Original project proposal

See the [original project proposal](docs/project-proposal.md) for the initial
project goals, design sketches, and source-permission considerations. The current
implementation decisions are recorded in [architecture decisions](docs/decisions.md).
