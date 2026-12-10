// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import test from "node:test";
import assert from "node:assert/strict";
import {
  deduplicateChunkIds,
  deriveConversationTitle,
  isValidUuid,
  messagesToExchanges,
  validateConversationTitle,
  validateConversationType,
} from "./validation.ts";
import { resolveChunkRowToCitation } from "./citation-resolver.ts";

const chunkA = "9c94a3e7-4b72-4a2e-8e49-000000000001";
const chunkB = "9c94a3e7-4b72-4a2e-8e49-000000000002";

test("UUID, title, and conversation type validation enforce constraints", () => {
  assert.equal(isValidUuid(chunkA), true);
  assert.equal(isValidUuid("not-a-uuid"), false);

  assert.equal(validateConversationTitle("  Moroni 7 study  "), "Moroni 7 study");
  assert.throws(() => validateConversationTitle("   "), RangeError);
  assert.throws(() => validateConversationTitle("x".repeat(201)), RangeError);
  assert.throws(() => validateConversationTitle(123), RangeError);

  assert.equal(deriveConversationTitle("  What   is   charity?  "), "What is charity?");
  const longTitle = deriveConversationTitle("a".repeat(250));
  assert.equal(longTitle.length, 200);
  assert.ok(longTitle.endsWith("..."));

  assert.equal(validateConversationType(undefined), "balanced");
  assert.equal(validateConversationType("research"), "research");
  assert.throws(() => validateConversationType("other"), RangeError);
});

test("deduplicateChunkIds preserves first-seen order and rejects invalid IDs", () => {
  assert.deepEqual(deduplicateChunkIds([chunkA, chunkB, chunkA]), [chunkA, chunkB]);
  assert.deepEqual(deduplicateChunkIds([]), []);
  assert.throws(() => deduplicateChunkIds(["bad-id"]), RangeError);
});

test("messagesToExchanges pairs ordered user and assistant messages cleanly", () => {
  const citation = {
    chunkId: chunkA,
    title: "Moroni 7",
    source: "scripture",
    locator: "Moroni 7:47",
    url: "https://www.churchofjesuschrist.org/study/scriptures/bofm/moro/7?lang=eng&id=p47#p47",
  };
  const exchanges = messagesToExchanges([
    {
      id: "m1",
      role: "user",
      content: "What is charity?",
      createdAt: "2026-12-10T00:00:00Z",
      messageIndex: 0,
      citations: [],
    },
    {
      id: "m2",
      role: "assistant",
      content: "Charity is the pure love of Christ.",
      createdAt: "2026-12-10T00:00:01Z",
      messageIndex: 1,
      citations: [citation],
    },
    {
      id: "m3",
      role: "user",
      content: "What does General Conference say?",
      createdAt: "2026-12-10T00:01:00Z",
      messageIndex: 2,
      citations: [],
    },
    {
      id: "m4",
      role: "assistant",
      content: "I do not have enough verified support.",
      createdAt: "2026-12-10T00:01:01Z",
      messageIndex: 3,
      citations: [],
    },
  ]);

  assert.equal(exchanges.length, 2);
  assert.deepEqual(exchanges[0], {
    id: "m1",
    question: "What is charity?",
    answer: "Charity is the pure love of Christ.",
    citations: [citation],
    kind: "answer",
  });
  assert.deepEqual(exchanges[1], {
    id: "m3",
    question: "What does General Conference say?",
    answer: "I do not have enough verified support.",
    citations: [],
    kind: "insufficient",
  });
});

test("resolveChunkRowToCitation resolves scripture verse ranges, paragraph chunks, and BYU speeches", () => {
  assert.deepEqual(
    resolveChunkRowToCitation({
      id: chunkA,
      book: "moro",
      chapter: 7,
      start_unit: 45,
      end_unit: 48,
      start_anchor: null,
      chunking_version: 1,
      publication: {
        title: "Book of Mormon",
        publication_type: "scripture",
        source_url: "https://www.churchofjesuschrist.org/study/scriptures/bofm?lang=eng",
        language: "eng",
      },
    }),
    {
      chunkId: chunkA,
      title: "Moroni 7",
      source: "scripture",
      locator: "Moroni 7:45-48",
      url: "https://www.churchofjesuschrist.org/study/scriptures/bofm/moro/7?lang=eng&id=p45-p48#p45",
    },
  );

  assert.deepEqual(
    resolveChunkRowToCitation({
      id: chunkA,
      book: "abr-fac",
      chapter: 1,
      start_unit: 1,
      end_unit: 2,
      start_anchor: "figure1_p1",
      chunking_version: 3,
      publication: {
        title: "Pearl of Great Price",
        publication_type: "scripture",
        source_url: "https://www.churchofjesuschrist.org/study/scriptures/pgp?lang=eng",
        language: "eng",
      },
    }),
    {
      chunkId: chunkA,
      title: "Facsimile 1",
      source: "scripture",
      locator: "Facsimile 1, paragraphs 1-2",
      url: "https://www.churchofjesuschrist.org/study/scriptures/pgp/abr/fac-1?lang=eng&id=figure1_p1#figure1_p1",
    },
  );

  assert.deepEqual(
    resolveChunkRowToCitation({
      id: chunkB,
      book: null,
      chapter: null,
      start_unit: 12,
      end_unit: 12,
      start_anchor: "h-receive",
      chunking_version: 2,
      publication: {
        title: "Joyfully Receive the Unexpected Messiah",
        publication_type: "byu_speech",
        source_url:
          "https://speeches.byu.edu/talks/dieter-f-uchtdorf/joyfully-receive-the-unexpected-messiah/",
        language: "eng",
      },
    }),
    {
      chunkId: chunkB,
      title: "Joyfully Receive the Unexpected Messiah",
      source: "byu_speech",
      locator: "Joyfully Receive the Unexpected Messiah, paragraph 12",
      url: "https://speeches.byu.edu/talks/dieter-f-uchtdorf/joyfully-receive-the-unexpected-messiah/#h-receive",
    },
  );
});

test("resolveChunkRowToCitation rejects unsupported publications or malformed anchors", () => {
  assert.throws(
    () =>
      resolveChunkRowToCitation({
        id: chunkA,
        book: "unknown-book",
        chapter: 1,
        start_unit: 1,
        end_unit: 1,
        start_anchor: null,
        chunking_version: 1,
        publication: {
          title: "Book of Mormon",
          publication_type: "scripture",
          source_url: "https://www.churchofjesuschrist.org/study/scriptures/bofm?lang=eng",
          language: "eng",
        },
      }),
    RangeError,
  );
  assert.throws(
    () =>
      resolveChunkRowToCitation({
        id: chunkA,
        book: "od",
        chapter: 1,
        start_unit: 1,
        end_unit: 1,
        start_anchor: "bad anchor",
        chunking_version: 3,
        publication: {
          title: "Doctrine and Covenants",
          publication_type: "scripture",
          source_url: "https://www.churchofjesuschrist.org/study/scriptures/dc-testament?lang=eng",
          language: "eng",
        },
      }),
    RangeError,
  );
});
