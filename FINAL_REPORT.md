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

1. **Coding with agents is hard.** Endeavoring to take on huge projects is actually quite difficult. I want to get good to the point that I don't have to use code, but man that was hard to orchestrate from my end. There were times I had to fight against the
2. **30 hours is simply not enough.** There is still a lot to figure out, and a lot I can still tweak with this, but I can see why passion projects can end up taking so much of someones time
3. **Ownership is a powerful motivator.** Building something I personally wanted to use felt different.. Making the architectural decisions and seeing my idea become a working application was one of the most rewarding experiences I have had in computer science! Truly loved what I did ehre.


## How did I use AI to build the project?

I personally did more of the architecting and bigger picture ideas, but AI did virtually all of the coding. It was so interesting to have it orchestrate that, but it played a huge part and I couldn't have built this without. Such a fascinating tool we have access to now.


## Why this project interests me

This project was interesting to me becasue it was something I genuiely wanted to use in my own life. I want to use this when I study. I also wanted to test ways on how to build an app from scratch that is completely my own. I found the whole process exhilirating!

## Failover, scaling, performance, authentication, and concurrency

- **Failover:** Reports errors and insufficient evidence. No backup provider.
- **Scaling:** Uses Next.js and Supabase; large-scale deployment is untested.
- **Performance:** Reuses embeddings and limits passages, history, and answer length.
- **Authentication:** Supabase Auth and row-level security protect user data; keys stay server-side.
- **Concurrency:** Database constraints prevent duplicate message positions, with one retry after a collision.
