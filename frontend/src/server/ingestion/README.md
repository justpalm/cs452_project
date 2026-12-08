# Notes for the User

The strategy method still isn't being used, but we are sharing types, which is better. I think I would need to define better what flow I am looking for here. Just kind of sloopy tbh.



# Offline ingestion preparation

One coordinator, interchangeable chunking strategies, separate source parsers and
citation strategies. Embedding generation and database persistence are deliberately
not part of this implementation; no fake embedding-provider abstraction was added.

```mermaid
flowchart LR
    CLI[Sample command] --> Coordinator[prepareIngestion]
    Coordinator --> Parser[Injected source parser]
    Parser --> Checks[Metadata and complete-unit checks]
    Checks --> Chunker[Injected chunking strategy]
    Chunker --> Verify[Coverage / boundary / text checks]
    Verify --> Records[Shared ERD record builder]
    Records --> Local[Ignored local JSON]
```

## Responsibilities

- [types.ts](types.ts): `ChunkingStrategy`, `SourceParser`, temporary `SourceUnit`
  and `ChunkDraft` contracts, and existing ERD publication metadata types. Boundary
  keys and passage text are transient pipeline data, never extra table columns.
- [pipeline.ts](pipeline.ts): async `prepareIngestion` checks registered IDs,
  awaits the injected parser, validates the source, calls the selected chunker,
  checks its output and invokes the shared record builder. No source-specific
  `if`/`switch` dispatch and no network/database/API clients.
- [parsers/local-samples.ts](parsers/local-samples.ts): separate Moroni and
  Uchtdorf parser adapters invoke the existing Python tools without a shell or
  `--fetch`. They normalize the parsed units to the shared contract and prepare
  source metadata, using the separate citation service for canonical URLs.
  These adapters remain pinned to the reviewed samples; they are not generalized
  PDF or BYU parsers. Python is a local extraction tool, not another backend service.
- [scripture-chunks.ts](scripture-chunks.ts): `scriptureChunkingStrategy` implements
  three whole verses per group; never cross a chapter. Existing
  `chunkScriptureChapter` callers retain their signatures and result shapes.
- [byu-chunks.ts](byu-chunks.ts): `byuChunkingStrategy` implements whole paragraphs
  to 800 Unicode code points with section boundaries and attached lists preserved.
  Existing `chunkByuSpeech` callers retain their API.
- [units.ts](units.ts): ordinary boundary-check functions, not validator classes.
  Reject incomplete/reordered/empty units and noncontiguous sections. Reject chunk
  gaps, overlap, boundary crossing, changed text, invented anchors or omitted tails.
  Readonly frozen copies prevent strategies from rewriting parser output.
- [records.ts](records.ts): one explicit ERD field mapping for every source,
  SHA-256 passage hashes, UUID/timestamp checks and duplicate-ID rejection.
  Embeddings stay null. Temporary text is not copied onto records.
- [registry.ts](registry.ts): existing immutable configuration IDs; unchanged by
  this structural refactor. [samples.ts](samples.ts) composes parser/strategy choices
  and fixed fixture identities without pretending to implement production lifecycle.

The shared [sample runner](../../../scripts/prepare-sample.mjs) reads the previous
creation time, calls the coordinator and writes only after all stages succeed.
The two source command files are thin entry points. Source extraction is now
inside the coordinator, not an extra shell step before record assembly.

## Run and check

From `frontend`:

```powershell
npm run sample:moroni
npm run sample:uchtdorf
npm run sample:check
npm run sample:uchtdorf:check
npm test
npm run lint
./node_modules/.bin/tsc --noEmit --incremental false
```

Both output JSON files were compared to their pre-refactor SHA-256 fingerprints:
byte-for-byte identical, including all records, IDs, creation times and hashes.
Expected counts remain 16 Moroni chunks and 21 Uchtdorf chunks. Tests additionally
exercise strategy injection, parser failure short-circuiting, both strategies
through one coordinator and rejection of corrupted inputs/outputs.

For another source, implement a parser returning the common units, select or
implement a `ChunkingStrategy`, register any new immutable configurations and
compose them at the entry point. Reuse citation strategies and the same coordinator
and record builder; do not grow a central source-specific conditional function.
Do not change the ERD or ingest new corpora merely to add an implementation.

The [Moroni notes](../../../../docs/moroni-7-sample.md) and
[Uchtdorf notes](../../../../docs/uchtdorf-sample.md) describe extraction rules and
local files. Existing environment files are not loaded by these sample commands.
Token counting, embedding-provider calls, database writes, production ID/retirement
handling, retrieval and generation remain out of scope.

