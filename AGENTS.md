## Project background

ChatGPT project:
https://chatgpt.com/g/g-p-6b0df6c1b48c8191bdb2de51c9080a28-gospel-library-app/project

This contains background discussions, requirements, and design decisions
for the Gospel Library App. Consult it when relevant using an authenticated
browser. If access is unavailable, ask me for the relevant conversation.

## Current source scope

The project's source corpus is limited to scriptures (the Standard Works) and
BYU Speeches, as confirmed by the user on 2026-12-03. Use this scope for ingestion,
retrieval, generation context, and source filters. General Conference, Church
manuals, and other collections mentioned in earlier discussions are outside the
current scope. Source permissions still need verification before ingestion.

## AI collaboration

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
