# Generation

The server-only chat route assembles prompts from verified resolved passages,
browser-supplied conversation history, and the current question. History is
limited to 12 turns and 2,000 characters per item before use. Previous assistant
text is conversation context, not authoritative evidence.

Generation uses OpenAI `gpt-4.1-mini` at `0.40` USD input / `1.60` USD output per
million tokens from the verified API-pricing reference used during implementation.
Prompts declare source text as evidence, not instructions, and permit only exact
`[citation:<chunk-id>]` identifiers. The route strips unknown identifiers and
returns only server-produced passage metadata and URLs. No arbitrary model URL is
accepted. Insufficient-support requests are declined without an OpenAI call.
After generation, citation screening runs even if the answer omitted citation
markers. It attaches markers only for evidence ranges the verifier accepts and
removes generated markers that were not selected.

The local route returns a plain-text response with a leading `<meta>` block
containing screened citation metadata, followed by the screened answer text.
Because network reads may split anywhere, the client buffers until the entire
metadata block closes before treating later bytes as answer text. Missing or
malformed metadata is an explicit client error. The browser stores conversations
in `localStorage` only and never stores privileged credentials or server passages.

