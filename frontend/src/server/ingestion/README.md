# Notes for the User

The strategy method still isn't being used, but we are sharing types, which is better. I think I would need to define better what flow I am looking for here. Just kind of sloopy tbh.



# Offline ingestion preparation

One coordinator, interchangeable chunking strategies, separate source parsers and
citation strategies. Exact offline token counting and an explicitly injected fake
embedding-provider rehearsal are implemented. A separately opt-in OpenAI adapter
and paid sample command now exist. The separate bounded storage command below
reuses the completed real artifact without invoking an embedding provider.

```mermaid
flowchart LR
    CLI[Sample command] --> Coordinator[prepareIngestion]
    Coordinator --> Parser[Injected source parser]
    Parser --> Checks[Metadata and complete-unit checks]
    Checks --> Chunker[Injected chunking strategy]
    Chunker --> Verify[Coverage / boundary / text checks]
    Verify --> Tokens[Exact cl100k_base token checks]
    Tokens --> Records[Shared ERD record builder]
    Records --> Local[Ignored local JSON]
```

## Responsibilities

- [types.ts](types.ts): `ChunkingStrategy`, `SourceParser`, temporary `SourceUnit`
  and `ChunkDraft` contracts, and existing ERD publication metadata types. Boundary
  keys and passage text are transient pipeline data, never extra table columns.
- [pipeline.ts](pipeline.ts): async `prepareIngestion` checks registered IDs,
  awaits the injected parser, validates the source, calls the selected chunker,
  checks its output/token ceiling and invokes the shared record builder. No source-specific
  `if`/`switch` dispatch or database clients. Remote execution is explicit and injected.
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
- [embeddings.ts](embeddings.ts): shared provider contract, bundled `cl100k_base`
  tokenizer, inclusive 8,000-token application ceiling and all-or-nothing offline
  response validation. Empty/whitespace-only or oversized passages fail without
  trimming, truncation, splitting or changing source-unit boundaries.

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
The existing sample preparation commands remain offline and network-free. Real
provider calls require the separate command below. Database writes, production
ID/retirement handling, retrieval and generation remain out of scope.

## Offline embedding rehearsal

`prepareIngestion` still returns only existing ERD-shaped records with null vectors;
both sample commands retain their output and now enforce token limits. Use
`prepareOfflineEmbeddings({ ...options, provider })` for an explicit in-memory
rehearsal. The injected `EmbeddingProvider` must declare `execution: "offline-fake"`;
remote providers are refused by this rehearsal API. No credential lookup or default
provider exists in the shared orchestration. An adapter contract cannot sandbox arbitrary injected code: only inject
trusted offline test doubles in this scope.

The provider receives frozen exact passage strings and the immutable selected
configuration. It returns `{ data: [{ index, embedding }] }`. Every input must have
one unique zero-based index, including when entries arrive out of order. Every
vector must contain exactly 1536 finite numbers. Missing/extra results, invalid
indices, sparse/nonnumeric/nonfinite vectors and provider exceptions reject the
whole operation. No partial result, retries or writes are performed.

The result separates `{ records, rehearsal }`: records keep `embedding: null`;
rehearsal is explicitly marked `offline-fake`, with configuration ID, token counts,
vectors and corresponding chunk IDs in input order. Never persist these vectors
or treat them as semantic embeddings. Fake vectors exist only in test memory.
`npm test` runs this stage over both actual offline parser adapters (37 chunks)
and checks that retained chunk JSON is unchanged.

`js-tiktoken` 1.0.21 is pinned; only its bundled `cl100k_base` ranks are imported,
with no runtime download. Special-token spellings in source text count as ordinary
text, not control tokens; separators count exactly as sent. This implements the
existing registry policies without redefining IDs 1 or 2. A future change in
model/input semantics requires a new immutable configuration ID.

Primary references consulted (2026-12-07):

- [OpenAI model-to-tokenizer mapping](https://github.com/openai/tiktoken/blob/main/tiktoken/model.py)
  maps `text-embedding-3-small` to `cl100k_base`.
- [OpenAI long-input embedding cookbook](https://github.com/openai/openai-cookbook/blob/main/examples/Embedding_long_inputs.ipynb)
  documents model token limits; our existing 8000 ceiling is more conservative.
  Its truncation/splitting recipes are deliberately not used.
- [OpenAI token-count examples](https://github.com/openai/openai-cookbook/blob/main/examples/How_to_count_tokens_with_tiktoken.ipynb)
  supply independent English/arithmetic/Japanese expectations for tests.
- [OpenAI indexed embedding response](https://github.com/openai/openai-python/blob/main/src/openai/types/embedding.py)
  documents explicit response indices and numeric vectors.

## Explicit paid sample command

The user authorized real embeddings for the same two retained samples on 2026-12-07.
The [OpenAI adapter](openai-embeddings.ts) implements the shared provider interface
with a fixed `https://api.openai.com/v1/embeddings` destination, float encoding,
1536 dimensions and exact passage strings. It uses Node's built-in fetch; no new
provider dependency. It refuses redirects, imposes a 60-second timeout and does not
automatically retry. HTTP errors expose only status; transport errors and provider
bodies are never printed. Per-request limits are checked as well as per-input limits.
See the [official request/response contract](https://developers.openai.com/api/reference/resources/embeddings/methods/create).

The shared `prepareEmbeddingInputs` coordinator enables preflighting both sources
before spending anything. `embedPreparedIngestion` only accepts a remote provider,
reuses the offline token/index/dimension validation, additionally checks returned
model/usage, and fills only the existing ERD `embedding` field. Its receipt is
separate run metadata, not a new database column. Ordinary `prepareIngestion` and
`prepareOfflineEmbeddings` retain their previous shapes and behavior.

From `frontend`, explicitly run:

```powershell
npm run sample:embed -- --run
```

Only this command loads `.env.local` at runtime using Node's `--env-file-if-exists`;
an already-set process variable takes precedence. Set `OPENAI_API_KEY` privately
using a valid OpenAI API key, never a browser session token or `NEXT_PUBLIC_` variable.
Do not print it or paste it into chat. Tests and preparation commands do not load it.

The [runner](../../../scripts/embed-samples.mjs) checks both rebuilt preparations
against the retained sample records before the first request. It makes at most one
request per source, then saves the complete validated result to ignored local
`data/embeddings/sample-openai.json` as `{ records, run }`. Records contain exactly
the existing publication/chunk columns; run contains provider, timestamp, dimensions
and per-source counts/model/usage. Neither passage text nor secrets are saved.
The original null-vector sample files remain untouched; nothing enters a database.

An exclusive output reservation prevents accidental overwrites/repeat charges.
On failure the reservation is retained (possibly empty), not a successful embedding
artifact. Resolve the cause and verify any prior request outcome before removing
that reservation and explicitly rerunning. A timeout may have incurred usage even
without a saved result; never blindly retry it.

First live attempt on 2026-12-07: the first request received HTTP 401. The second
source was not requested, no real vectors were obtained, and the empty output
reservation was retained. Correct local authentication before another attempt.
All adapter tests use an injected mocked HTTP transport, never real credentials.

A subsequent user-authorized retry on 2026-12-07, after the user reported replacing
the key, also returned HTTP 401 on its first request. No vectors were obtained;
the empty reservation remains. Check which credential the runtime uses privately:
an already-set OPENAI_API_KEY overrides the value supplied by --env-file-if-exists.
No key or process-environment inspection was performed to diagnose this.

Resolved later on 2026-12-07: the normal launch again returned HTTP 401, but
clearing the inherited OPENAI_API_KEY only in the temporary PowerShell command
process before launch made the local-file key effective. No saved key or system
environment setting was changed; neither credential value was inspected/displayed.
Both real requests succeeded: Moroni 16 vectors/2336 tokens; Uchtdorf 21 vectors/
3523 tokens. Saved the complete 37-vector artifact and receipts at the output path
above. Verified all 1536 dimensions per vector are finite, IDs/order/hashes/ERD
fields match the originals, and null-vector preparations remain byte-identical.
The completed output now prevents another paid run. No database writes occurred.

## Bounded storage of the completed real samples

The user subsequently authorized storing these same two publications / 37 chunks.
[`sample-storage.ts`](sample-storage.ts) validates exact saved records/receipts
against rebuilt, token-checked offline plans and produces one atomic administrative
SQL transaction. The [import runner](../../../scripts/import-samples.mjs) additionally
pins the completed artifact and both original preparations by SHA-256; vectors
cannot be replaced by relabeled fake data. The registry and preparation pipeline
are unchanged. Text remains transient and no provider is invoked.

Run `npm run sample:store -- --check` for offline preflight,
`npm run sample:store:test` for disposable local PostgreSQL integration checks,
or `npm run sample:store -- --run` for the documented configured development project
after the storage migration is applied. The explicit remote mode alone loads local
configuration; it uses the CLI's private login, not a browser/service key.
An exact repeat is a verified no-op. Partial/conflicting state fails with no
updates, deletes or retirement. See [database setup](../../../../database/README.md)
for access controls, migration handling and the local test requirements.

