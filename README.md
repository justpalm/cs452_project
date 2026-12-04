# Gospel Library AI

A source-grounded study application. The first product goal is one question in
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

Open http://localhost:3000. The foundation page and `/api/health` work without
credentials. Add Supabase settings to `.env.local` when connecting a project;
restart the development server after changing environment variables.
The status check verifies the Next.js server, not database connectivity.

## Verify

Run these commands from `frontend`:

```powershell
npm run lint
npm run typecheck
npm run build
```

`npm start` serves the production build after `npm run build`.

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
output, and local environment files are omitted. Ingestion, retrieval, generation,
and features currently contain README guidance for future implementation.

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

This is the repository and application foundation. Authentication, schema
migrations, ingestion, retrieval, chat persistence, and AI generation are not
implemented yet. No Supabase project or AI provider account is created by setup.
See the [roadmap](./docs/roadmap.md) for the next steps.

Never commit `.env.local`, database secrets, downloaded content, or generated
embeddings. A Supabase publishable key may be exposed to the browser; database
policies must enforce data access when the schema is introduced. Provider keys
and any Supabase secret key belong only in server-side environment variables.


## Original project proposal

See the [original project proposal](docs/project-proposal.md) for the initial
project goals, design sketches, and source-permission considerations. The current
implementation decisions are recorded in [architecture decisions](docs/decisions.md).
