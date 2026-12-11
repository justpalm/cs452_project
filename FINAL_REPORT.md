# Gospel Library AI — Final Report

## Project summary

Gospel Library AI is a conversational study application that helps users explore gospel questions through the Standard Works, selected Study Resources, and one retained BYU speech. It uses retrieval-augmented generation (RAG) to find relevant passages and generate concise answers with clickable source references, helping users return to the original text for deeper study. The application combines a Next.js/React interface, Supabase authentication and PostgreSQL with pgvector, and OpenAI embeddings and answer generation.

## Diagrams

### 1. Application architecture

```mermaid
flowchart TD
    UI["Study workspace<br/>React / Next.js"] <-->|Sign in| AUTH["Supabase Auth"]
    UI <-->|Questions and answers| SERVER["Next.js server<br/>Authentication, retrieval, generation"]
    SERVER <-->|Search and saved conversations| DB["Supabase PostgreSQL + pgvector"]
    SERVER <-->|Embeddings, answers, citation screening| AI["OpenAI API"]
    SOURCES["Retained source files<br/>Scriptures, Study Resources, BYU speech"] -->|Resolve passage text| SERVER
```

The browser uses the application server for AI requests and passage retrieval; privileged API keys remain on the server.

### 2. Question-to-answer workflow

```mermaid
flowchart TD
    Q["User asks a question<br/>and selects sources"] --> E["Embed the question"]
    E --> R["Search and rank relevant passages"]
    R --> V["Resolve and verify source text"]
    V --> S{"Enough supporting evidence?"}
    S -->|No| N["Explain that support is insufficient"]
    S -->|Yes| G["Generate an answer from the passages"]
    G --> C["Screen citation support"]
    C --> A["Save and display answer<br/>with clickable source cards"]
```

## Demo video

[Watch the project demonstration](https://1drv.ms/v/c/aef8543b2aa425b5/IQBJV-mlYgA4SomJBfgJWtirAdwiU0g4AQYfvAOOEpNPjDY?e=feP2aH)

## What did I learn?

1. **Building with AI agents still requires careful leadership.** I wanted to see how far I could get by directing agents instead of writing code myself. Coordinating a large project was harder than I expected: I sometimes had to push back when an agent misunderstood my intent or took the project in an unintended direction. Clear requirements, small tasks, and checking the results mattered much more than I anticipated.
2. **Thirty hours goes quickly when building something from scratch.** There is still a lot I could refine, from retrieval quality to the overall user experience. This helped me understand why passion projects can consume so much time: there is always another worthwhile improvement to make.
3. **Ownership is a powerful motivator.** Building something I personally wanted to use felt different from completing a typical course assignment. Making the architectural decisions and seeing my idea become a working application was one of the most rewarding experiences I have had in computer science.

## Does the project integrate with AI?

Yes. At its core, this is a RAG application. Source passages are embedded ahead of time using OpenAI, and their vectors and reference metadata are stored in Supabase. When a user asks a question, the application embeds the question, retrieves relevant passages, resolves their text from retained source files, and asks an OpenAI language model to produce a source-grounded answer. A separate AI screening step checks citation support before the response is shown. These checks reduce unsupported answers but do not guarantee accuracy; users can inspect the linked sources themselves.

## How did I use AI to build the project?

I focused primarily on the architecture, requirements, and overall direction, while AI agents wrote virtually all of the code. I directed implementation, clarified the behavior I wanted, and gave feedback as the project developed. AI played a major role in making this project possible, but orchestrating its work was a substantial part of my own effort. I also used AI to help polish this report and create its diagrams.

## Why this project interests me

This is something I genuinely want to use in my own scripture study. I wanted a tool that could help me explore questions while keeping the original sources easy to find. I also wanted to experience building an application from scratch that felt completely my own. The combination of personal usefulness, creative freedom, and technical challenge made the process exhilarating.

## Failover, scaling, performance, authentication, and concurrency

- **Failover:** The prototype uses explicit errors and timeouts rather than silently substituting unsupported answers. If retrieval finds insufficient evidence, it returns an explanation instead of generating an answer. Provider failures are reported without automatic paid-call retries. There is no secondary AI provider or application-managed multi-region failover.
- **Scaling:** Next.js separates the browser interface from server-side processing, while Supabase provides the shared database. Scaling beyond the prototype would require distributing the retained source files to every server instance, load testing, rate limiting, and database/search tuning; large-scale operation has not been demonstrated.
- **Performance:** Passage embeddings are generated ahead of time and reused. Retrieval requests up to 20 candidates and selects four evidence passages for the initial answer. Bounded conversation history and answer length help control cost and latency; generation and citation screening still add sequential API calls.
- **Authentication:** Supabase Auth identifies users. Server routes check authentication, and database row-level security restricts access to each user's conversations, messages, and citations. OpenAI and Supabase service-role keys stay server-side.
- **Concurrency:** A unique database constraint on conversation ID and message index prevents duplicate message positions. When concurrent saves collide, the server reloads the next index and retries the message insert once. This is basic collision handling, not a guarantee that simultaneous requests use the latest conversation context.
