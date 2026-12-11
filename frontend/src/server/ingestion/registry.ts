// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";

// Independent immutable ID spaces. Never redefine an assigned ID.
export const parsers = Object.freeze({
  12: Object.freeze({
    source: "English Standard Works HTML chapters",
    sourceSha256: null, // Each acquired snapshot has its own local cache hash.
    rules: "One article body-block; consecutive p1-pN verse paragraphs; omit superscripts, note references and verse-number spans; NFC and whitespace collapse; retain whole verses; canonical work/book/chapter coverage checks",
  }),
  11: Object.freeze({
    source: "English BYU speech HTML",
    sourceSha256: null,
    rules: "One individual-speech__content; direct paragraph blocks; h2 IDs define boundaries; recognized lists attach to preceding paragraph; omit superscripts and terminal copyright; br becomes space; NFC and whitespace collapse; reject unexpected blocks",
  }),
  10: Object.freeze({
    source: "English Gospel Library HTML content pages",
    sourceSha256: null,
    rules: "One article body-block; whole paragraphs and attached list items; h2-h4 boundaries; preserve actual paragraph IDs; omit navigation, figures, notes and superscripts; br becomes space; NFC and whitespace collapse; reject tables/media; page-local numbering",
  }),

  9: Object.freeze({ source: "Study Resources semantic-v4 retained English text",
    rules: "Semantic-v3 topic/heading extraction; table text excludes responsive card labels and verifies colspan/rowspan copies against substantive primary text before deduplication; expand spans into correct column context; exclude images and visual collections" }),
  8: Object.freeze({ source: "Study Resources semantic-v3 retained text and source topic headings",
    rules: "Semantic-v2 body and table topology retained; prefix source headings outside body-block as well as internal headings; pinned 8930-leaf inventory; exclude maps/photos and images; no cross-reference fetching" }),
  7: Object.freeze({ source: "Study Resources retained English text, excluding visual collections",
    rules: "Pinned leaf inventory; semantic-v2 headings, whole paragraphs and table rows with span/column context; no fetched cross-reference destinations; retained catalogue verifies exact chunk text and anchors" }),
  6: Object.freeze({
    source: "Retained expansion numbered verses; numeric locators without stored anchors",
    sourceSha256: "7fba2e71abb4ec71c86c3ba28dc792b5a1838f0c19cf34642e6d0e88de2d762f",
    rules: "Parser 4 text/exclusions unchanged; retained source keeps HTML anchors, but persisted/runtime verse units have null anchors; citations derive pN from validated verse bounds; hashes, embedding inputs and stable chunk IDs unchanged",
  }),
  4: Object.freeze({
    source: "Retained English D&C, PGP, OT and NT verse pages",
    sourceSha256: "7fba2e71abb4ec71c86c3ba28dc792b5a1838f0c19cf34642e6d0e88de2d762f",
    rules: "Pinned 1348-page collection; numbered whole verses only; UTF-8 NFC and collapsed layout whitespace; retain linked words, omit superscript markers and visible verse numbers; preserve actual pN anchors; chapter boundaries",
  }),
  5: Object.freeze({
    source: "Retained declarations, facsimile explanations and Cowdery account; filtered v2 policy",
    sourceSha256: "7fba2e71abb4ec71c86c3ba28dc792b5a1838f0c19cf34642e6d0e88de2d762f",
    rules: "V2 plan SHA256 953c879935c253eb307c013c6a91df8c4dbce28c91176cd419d89d43290cd45e; remove reviewed signature/sign-off/closing-note/label anchors; preserve substantive paragraphs and actual HTML anchors; searchable paragraph ordinals restart per stream; boundaries at sections and excluded spans; facsimiles use abr-fac book locator",
  }),
  3: Object.freeze({
    source: "Book of Mormon official Church study chapter pages",
    sourceSha256: "aabf2ea9f0cff2852aea50aeaf5e8cb6d13d151700613b32b68a11070769e548",
    rules: "Fetch 239 bounded English official chapter pages; preserve p1-pN verse paragraphs; remove footnote links and verse-number prefixes; NFC; whitespace-collapse; verify ordered verse numbers and final Moroni 10:34",
  }),
  2: Object.freeze({
    source: "BYU Uchtdorf 2025-04-15 retained HTML snapshot only",
    sourceSha256: "8af2edbe9a8d64ed84ddb5551d27839aad01625e950021b2eba9132136ea99ce",
    rules: "One individual-speech__content container; direct wp-block-paragraph p elements numbered globally; wp-block-heading h2 ids define sections but add no passage text; omit recognized footnote superscripts and exact terminal copyright notice; attach direct wp-block-list items to preceding paragraph with two LF then LF between items; NFC and whitespace-collapse each paragraph/list item; fail on unexpected blocks; verify title/author/date, 78 paragraphs and seven sections",
  }),
  1: Object.freeze({
    source: "English Triple Combination printed 6/2013; Moroni 7 only",
    sourceSha256: "f2d6d2545e871abe67b5ded9afc09380813f28a424c367a2426445a9d974a6fe",
    rules: "Pinned layout; left then right column; exclude header, summary and footnotes; remove small single-letter cross-references; unnumbered opening verse then consecutive 2-48; stop at Chapter 8; NFC; collapse whitespace; join lower-case words split at line-end ASCII/soft hyphens; reject unresolved soft hyphens/replacement characters",
  }),
});

export const chunkers = Object.freeze({
  7: Object.freeze({ source: "church_publication", separator: "\n\n",
    rules: "Study Resources: one publication page per entry; repeat section and entry title plus heading context in every chunk; at most two whole paragraph-like units per chunk; table rows stay standalone; preserve all source units and anchors without overlap or truncation" }),
  6: Object.freeze({ source: "church_publication", separator: "\n\n",
    rules: "Semantic-v4 exact whole-unit 800-character groups, heading/kind boundaries; one labeled row per table chunk; full source heading prefix once; no overlaps or truncation" }),
  5: Object.freeze({ source: "church_publication", separator: "\n\n",
    rules: "Semantic-v3: exact whole-unit 800-character groups, separate heading/kind boundaries, one labeled table row per chunk, prefix full source heading context once" }),
  4: Object.freeze({ source: "church_publication", separator: "\n\n",
    rules: "Semantic-v2 whole units accumulated to 800 characters, separate heading/kind boundaries, one table row per chunk, source headings prefixed once; retained catalogue is the deterministic grouping contract" }),
  3: Object.freeze({
    source: "scripture", paragraphsPerChunk: 3, separator: "\n\n",
    rules: "Three whole searchable paragraphs; short final groups; restart at section/exclusion/page boundaries; no overlap, splitting or truncation; paragraph ordinals are not verse/figure numbers",
  }),
  2: Object.freeze({
    source: "byu_speech", targetCharacters: 800, separator: "\n\n",
    rules: "Accumulate whole paragraph units to >=800 Unicode code points in joined text, including spaces and LF separators; attached lists are part of introducing unit; restart at headings; retain short section-final groups; no overlap, truncation or splitting; reject oversized inputs before future embedding calls",
  }),
  1: Object.freeze({
    source: "scripture", versesPerChunk: 3, separator: "\n\n",
    rules: "Complete chapter; whole verses only; no overlap; shorter final group retained; no truncation or splitting; oversized embedding inputs must be rejected, never silently altered",
  }),
});

export const embeddingConfigurations = Object.freeze({
  7: Object.freeze({ provider: "OpenAI", model: "text-embedding-3-small", dimensions: 1536,
    encoding_format: "float", maxInputTokens: 8000,
    preprocessing: "Exact Study Resources entry chunk text: section title, entry title, heading context, and up to two whole paragraph-like units; standalone table rows; no further modification or truncation; reject empty/oversized inputs", revision: null }),
  6: Object.freeze({ provider: "OpenAI", model: "text-embedding-3-small", dimensions: 1536,
    encoding_format: "float", maxInputTokens: 8000,
    preprocessing: "Exact Study Resources semantic-v4 chunk text; source headings and primary table text with column context, without responsive duplicate card labels; reject empty/oversized inputs without alteration", revision: null }),
  5: Object.freeze({ provider: "OpenAI", model: "text-embedding-3-small", dimensions: 1536,
    encoding_format: "float", maxInputTokens: 8000,
    preprocessing: "Exact Study Resources semantic-v3 text including exterior source topic and internal headings and labeled table rows; no further modification or truncation", revision: null }),
  4: Object.freeze({
    provider: "OpenAI", model: "text-embedding-3-small", dimensions: 1536,
    encoding_format: "float", maxInputTokens: 8000,
    preprocessing: "Exact Study Resources semantic-v2 chunk text including source heading context and labeled table rows; no further normalization, splitting or truncation; reject empty/oversized inputs. Local artifact configuration only; not enabled in hosted storage/search.",
    revision: null,
  }),
  3: Object.freeze({
    provider: "OpenAI", model: "text-embedding-3-small", dimensions: 1536,
    encoding_format: "float", maxInputTokens: 8000,
    preprocessing: "Exact registered chunker 3 paragraph text, two LF separators, no reference labels/URLs or other normalization; reject empty/oversized inputs",
    revision: null,
  }),
  2: Object.freeze({
    provider: "OpenAI", model: "text-embedding-3-small", dimensions: 1536,
    encoding_format: "float", maxInputTokens: 8000,
    preprocessing: "Use chunker 2 text without further modification; no heading labels or URLs; reject empty input; reject over-limit input rather than truncating",
    revision: null,
  }),
  1: Object.freeze({
    provider: "OpenAI", model: "text-embedding-3-small", dimensions: 1536,
    encoding_format: "float",
    maxInputTokens: 8000, // Application ceiling; must be checked before any future API call.
    preprocessing: "Use chunker 1 text without further modification; no reference labels or URLs; reject empty input; reject over-limit input rather than truncating",
    // This registry selects settings. Token counting and API calls remain unimplemented.
    revision: null,
  }),
});
