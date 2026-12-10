// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";

// Independent immutable ID spaces. Never redefine an assigned ID.
export const parsers = Object.freeze({
  6: Object.freeze({
    source: "English Standard Works HTML chapters",
    sourceSha256: null, // Each acquired snapshot has its own local cache hash.
    rules: "One article body-block; consecutive p1-pN verse paragraphs; omit superscripts, note references and verse-number spans; NFC and whitespace collapse; retain whole verses; canonical work/book/chapter coverage checks",
  }),
  5: Object.freeze({
    source: "English BYU speech HTML",
    sourceSha256: null,
    rules: "One individual-speech__content; direct paragraph blocks; h2 IDs define boundaries; recognized lists attach to preceding paragraph; omit superscripts and terminal copyright; br becomes space; NFC and whitespace collapse; reject unexpected blocks",
  }),
  4: Object.freeze({
    source: "English Gospel Library HTML content pages",
    sourceSha256: null,
    rules: "One article body-block; whole paragraphs and attached list items; h2-h4 boundaries; preserve actual paragraph IDs; omit navigation, figures, notes and superscripts; br becomes space; NFC and whitespace collapse; reject tables/media; page-local numbering",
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
