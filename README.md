# Gospel Library AI

A source-grounded study application limited to scriptures (the Standard Works)
and BYU Speeches. The first product goal is one question in
Balanced mode returning an answer summary and verifiable source citations.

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

Open http://localhost:3000. The simulated study workspace and `/api/health` work without
credentials. Add Supabase settings to `.env.local` when connecting a project;
restart the development server after changing environment variables.
The `/status` page's **Check database connection** button verifies PostgreSQL SQL execution
and known pgvector distances through the Next.js server. It requires the migration
described in [database setup](database/README.md).
`/api/health` checks server liveness only; `/api/health/database` checks database
readiness and returns HTTP 503 when configuration, connectivity, or vector checks fail.

## Interface smoke check

At `/`, select **Try the example**, then send. Expect a clearly labeled mock
summary and two clickable reference cards. Disable either source and send again;
the new reply should use only the selected source, without changing earlier
replies. Disable both: sending must be unavailable. Blank/whitespace questions
must not send. Enter sends; Shift+Enter inserts a newline (2,000-character limit).
Create a conversation, switch between histories, and refresh: only the initial
empty conversation and labeled demo should remain. Drafts clear when switching
conversations. At narrow widths, use the history toggle; cards should stack with
no horizontal overflow. `/status` retains the foundation health controls.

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

PDF extraction, BYU parsing, chunking, context expansion, embeddings and database
ingestion are not implemented by these utilities. The simulated chat is unchanged.

## Ingestion and indexing strategy

Design decision recorded on 2026-12-04; ingestion and application tables are not
implemented yet. Each chunk will retain three positive integer identifiers:

| Chunk field | What its identifier refers to |
| --- | --- |
| `parser_version` | Source-specific extraction rules, including paragraph counting, headings, footnotes, and text normalization |
| `chunking_version` | Grouping rules, including target size, source boundaries, overlap, and treatment of long units |
| `embedding_model` | An embedding configuration: provider, exact model/revision where available, dimensions, and input preprocessing/settings |

These are application-defined identifiers, not provider model names or database
search indexes. Define each strategy once in a shared registry rather than
repeating its description on every chunk. This section is the documentation
home for that registry until ingestion configuration exists in code; keep it
aligned with that configuration when implemented. Database lookup tables can
enforce these references later if needed; none have been created or selected
as an implementation requirement.

The registry spaces below are ready to fill in. `TBD` rows are planning
placeholders, not assigned IDs or finalized strategy definitions. Assign a
positive integer only once its complete definition is recorded.

### Parsing strategy registry

| Parser ID | Source | Extraction and unit numbering | Headings/footnotes | Text normalization | Status |
| --- | --- | --- | --- | --- | --- |
| TBD | Scriptures | Extract numbered verses; exact rules TBD | TBD | TBD | Not assigned |
| TBD | BYU Speeches | Extract speech-body paragraphs; counting rules TBD | TBD | TBD | Not assigned |

### Chunking strategy registry

| Chunking ID | Source | Target grouping | Boundaries and final chunk | Overlap/token handling | Status |
| --- | --- | --- | --- | --- | --- |
| TBD | Scriptures | 3 whole verses | Stay within chapter/section; allow shorter final chunk | No embedding overlap; oversized-unit handling TBD | Initial policy agreed; not implemented or assigned |
| TBD | BYU Speeches | Accumulate whole paragraphs to at least 800 cleaned characters, including spaces | Restart at section headings; allow shorter final chunk; lists stay with introducing paragraph | No embedding overlap; exact normalization/counting and oversized-unit handling TBD | Initial policy agreed; not implemented or assigned |

Splitting within a verse or paragraph requires finer locators before use.

Initial retrieval policy: resolve the matching chunk plus one verse (scriptures)
or paragraph (BYU) before and after, staying within its chapter/section and source.
Merge overlapping context ranges; cite only actual supporting units. This context
does not alter stored embeddings. Context expansion remains unimplemented and
does not assign a chunking ID. Complete parsing, separator counting and token-limit
rules must be recorded before assigning immutable strategy IDs.

### Embedding configuration registry

| Embedding ID | Provider | Model/revision | Dimensions | Input preprocessing/settings | Status |
| --- | --- | --- | --- | --- | --- |
| TBD | TBD | TBD | TBD | TBD | Not assigned |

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
| [AGENTS.md](./AGENTS.md) | Project references and contributor instructions |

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

The Balanced-mode mock interface is implemented at `/`. Replies are fixed
examples, not answers generated for the submitted question. Source filters select
hand-picked scripture and BYU Speeches examples for new replies only. Conversations
live in React memory and reset on refresh; there is no authentication or persistent
history. A development Supabase project
has been connected and the pgvector/readiness migration applied and verified.
Authentication, application tables, ingestion, retrieval, chat persistence, and AI
generation are not implemented yet. Following the local setup commands does not
provision a new Supabase project or AI provider account.
See the [roadmap](./docs/roadmap.md) for the next steps.

Never commit `.env.local`, database secrets, downloaded content, or generated
embeddings. A Supabase publishable key may be exposed to the browser; database
policies must enforce data access when the schema is introduced. Provider keys
and any Supabase secret key belong only in server-side environment variables.


## Original project proposal

See the [original project proposal](docs/project-proposal.md) for the initial
project goals, design sketches, and source-permission considerations. The current
implementation decisions are recorded in [architecture decisions](docs/decisions.md).
