# Bounded Uchtdorf sample

Source: Dieter F. Uchtdorf, [Joyfully Receive the Unexpected Messiah](https://speeches.byu.edu/talks/dieter-f-uchtdorf/joyfully-receive-the-unexpected-messiah/),
BYU devotional, April 15, 2025. Title, author and date were checked against the
public HTML. The user requested the same preparation as Moroni 7; this authorized
one unauthenticated public-page download, not a broader crawl. No secrets,
credentialed requests, paid APIs, embeddings or database writes were used.

## Result

Ignored local `data/samples/uchtdorf-2025-04-15/chunks.json` contains one
PUBLICATIONS row and 21 CONTENT_CHUNKS rows with exactly the columns in the
[saved ERD](erd/gospel-library-ai.pdf). All 78 body paragraphs are covered once,
within seven sections. Two lists are attached to their introducing paragraphs
(units 31 and 76), not counted as additional paragraph units. No chunks overlap
or cross headings. There are no extra text, page, debug, display-reference or URL
columns on the chunk rows. Optional anchors are the actual heading IDs, not
invented paragraph anchors; multiple chunks can share one section anchor.

The publication stores the verified speech URL in `source_url`; `fetch_url` is
null because the permitted fetch URL is the same. Edition and scripture fields
are null. Chunk `embedding` remains null because vectors do not yet exist.
Parser/chunker/embedding configuration references are integer ID 2 in their
independent [registries](../frontend/src/server/ingestion/registry.ts). Existing
Moroni ID 1 definitions are unchanged. Embedding configuration 2 keeps OpenAI
`text-embedding-3-small`, 1536 dimensions, float output and an 8,000-token
application ceiling, specifying exact chunker 2 input rather than changing the
immutable chunker 1 configuration. Token counting and provider calls remain
unimplemented. Stable fixture UUIDs and creation timestamps survive identical
reruns; production re-ingestion/retirement handling is not implemented.

`paragraphs.json` in the same ignored folder contains only temporary numbered
paragraph text and its verified section anchor, needed for grouping and hash
checks. This is parser input, not another database entity. The retained HTML is
`data/sources/byu-speeches/uchtdorf-2025-04-15.html`; no transcript is committed.

## Extraction and grouping

[The extractor](../frontend/scripts/extract-uchtdorf-sample.py) uses Python's
standard-library HTML parser, not a new dependency. It is pinned to the reviewed
HTML snapshot SHA-256
`8af2edbe9a8d64ed84ddb5551d27839aad01625e950021b2eba9132136ea99ce`.
It requires one `individual-speech__content` container and reads its direct
paragraphs, h2 headings and lists in source order. Headings mark boundaries but
are not embedded passage text. Recognized superscript footnote links and the
exact terminal copyright notice are excluded; navigation, external notes and
related-content blocks are outside the body. Unexpected body blocks, unknown
superscripts, duplicate/missing anchors, orphan lists or nested lists fail rather
than silently dropping content. This is a bounded adapter, not a general BYU parser.

Normalize each paragraph/list item to NFC and collapse whitespace. Attach list
items to the introduction with two LF characters before the list and one LF
between items. The paragraph and list form one indivisible unit. Preserve wording,
punctuation and list order; do not insert heading labels or footnote text.

[Chunker 2](../frontend/src/server/ingestion/byu-chunks.ts) accumulates complete
units until joined input reaches at least 800 Unicode code points, counting spaces
and separators. Separate paragraph units with two LF characters (two counted
characters). Flush at each heading and retain a shorter section-final group.
Never split, truncate or overlap a paragraph/list unit; an oversized unit stays
whole for preparation and must be rejected if a future embedding request would
exceed its limit. Counts are not tokens and do not establish embedding readiness.

The older 40-group preview used paragraph pairs. It remains a historical visual
preview, not the current sample's 800-character policy. The current 21 ranges are:

```text
1-4, 5-8, 9-10, 11-14, 15-18, 19-21, 22,
23-26, 27-31, 32-34, 35-42, 43-47, 48-52, 53,
54-55, 56-59, 60-62, 63-68, 69-71, 72-76, 77-78
```

## Run and verify

The entry point now calls the [shared ingestion coordinator](../frontend/src/server/ingestion/README.md).
It invokes the offline parser adapter and interchangeable chunker, validates
boundaries/output and uses one ERD record builder shared with Moroni. The resulting
JSON is byte-for-byte identical to the pre-refactor sample. No embedding step or
embedding-provider scaffolding is included.

From `frontend`, with the retained HTML available:

```powershell
npm run sample:uchtdorf
npm run sample:uchtdorf:check
npm test
npm run lint
./node_modules/.bin/tsc --noEmit --incremental false
```

These commands are offline. Only explicitly running
`python scripts/extract-uchtdorf-sample.py --fetch` makes a public request, to the
one hard-coded speech URL. A changed response fingerprint is rejected before
replacing the retained snapshot; review is required before adapting the parser.

Validation checks exact ERD field sets, publication metadata/linkage, all 78 units,
seven section ranges, two attached lists, all 21 expected chunk ranges, character
threshold/minimal grouping, hashes, real section-anchor citation URLs and null
ungenerated vectors. Five synthetic parser tests and five new chunking tests
cover footer/footnote removal, list attachment, invalid structure/numbering,
heading boundaries, shorter final groups, Unicode counting and unsplit long units.
The existing citation/Moroni tests are preserved. Lint and direct TypeScript
checking are run without Next.js wrappers that may load excluded environment files.

This does not implement live chat retrieval, context expansion, embeddings,
database ingestion or generation. Student review remains TODO.
