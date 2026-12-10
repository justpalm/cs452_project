// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";

// Independent immutable ID spaces. Never redefine an assigned ID.
export const parsers = Object.freeze({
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
