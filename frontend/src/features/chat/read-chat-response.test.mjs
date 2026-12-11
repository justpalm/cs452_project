// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import test from "node:test";
import assert from "node:assert/strict";
import { citationDisplay } from "./citation-display.ts";
import { readChatResponse } from "./read-chat-response.ts";
import { additionalRetrievedSources, collectExcludedChunkIds, isQuestionExhausted } from "./exchanges.ts";

const citation = {
  chunkId: "9c94a3e7-4b72-4a2e-8e49-000000000001",
  title: "Alma 32",
  source: "scripture",
  locator: "Alma 32:21",
  url: "https://www.churchofjesuschrist.org/study/scriptures/bofm/alma/32?lang=eng&id=p21#p21",
};
const conversationId = "11111111-2222-4333-8444-555555555555";

function byteChunks(value) {
  const bytes = new TextEncoder().encode(value);
  return new ReadableStream({
    start(controller) {
      for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
      controller.close();
    },
  });
}

test("citation metadata survives splits at every network byte boundary", async () => {
  const answer = "Faith brings hope [citation:9c94a3e7-4b72-4a2e-8e49-000000000001].";
  const wire = `<meta>${JSON.stringify({ citations: [citation] })}</meta>${answer}`;
  const updates = [];
  const result = await readChatResponse(byteChunks(wire), (text, citations) => {
    updates.push({ text, citations });
  });
  assert.equal(result.answer, answer);
  assert.deepEqual(result.citations, [citation]);
  assert.equal(result.conversationId, undefined);
  assert.equal(updates.at(-1).text, answer);
  assert.deepEqual(updates.at(-1).citations, [citation]);
});

test("metadata parses optional conversationId and forwards it to updates", async () => {
  const answer = "Hope in Christ [citation:9c94a3e7-4b72-4a2e-8e49-000000000001].";
  const wire = `<meta>${JSON.stringify({ conversationId, citations: [citation] })}</meta>${answer}`;
  const seenIds = [];
  const result = await readChatResponse(byteChunks(wire), (_text, _citations, id) => {
    seenIds.push(id);
  });
  assert.equal(result.conversationId, conversationId);
  assert.equal(seenIds.at(-1), conversationId);
});

test("missing or malformed citation metadata fails explicitly", async () => {
  for (const body of [
    "Answer without metadata",
    "<meta>{invalid}</meta>Answer",
    `<meta>${JSON.stringify({ citations: [{ ...citation, url: "javascript:alert(1)" }] })}</meta>Answer`,
    `<meta>${JSON.stringify({ conversationId: "not-a-uuid", citations: [citation] })}</meta>Answer`,
  ]) {
    await assert.rejects(readChatResponse(byteChunks(body), () => {}), /citation metadata/);
  }
});

test("collectExcludedChunkIds gathers unique chunk IDs for matching prompts", () => {
  const secondCitation = {
    ...citation,
    chunkId: "9c94a3e7-4b72-4a2e-8e49-000000000002",
  };
  const otherCitation = {
    ...citation,
    chunkId: "9c94a3e7-4b72-4a2e-8e49-000000000003",
  };
  const exchanges = [
    { id: "1", question: "What is faith?", answer: "A1", citations: [citation], kind: "answer" },
    { id: "2", question: "Other question", answer: "A2", citations: [otherCitation], kind: "answer" },
    { id: "3", question: "  What is faith? ", answer: "A3", citations: [citation, secondCitation], kind: "answer" },
  ];
  assert.deepEqual(collectExcludedChunkIds(exchanges, "What is faith?"), [
    citation.chunkId,
    secondCitation.chunkId,
  ]);
  assert.deepEqual(collectExcludedChunkIds(exchanges, "Unasked"), []);
});

test("isQuestionExhausted detects when the latest exchange for a prompt is insufficient", () => {
  const exchanges = [
    { id: "1", question: "What is faith?", answer: "A1", citations: [citation], kind: "answer" },
    { id: "2", question: "What is faith?", answer: "No more", citations: [], kind: "insufficient" },
    { id: "3", question: "What is hope?", answer: "A3", citations: [citation], kind: "answer" },
  ];
  assert.equal(isQuestionExhausted(exchanges, "What is faith?"), true);
  assert.equal(isQuestionExhausted(exchanges, "What is hope?"), false);
});

test("original search sources survive byte splits without changing the answer or citations", async () => {
  const extra = { ...citation, chunkId: "9c94a3e7-4b72-4a2e-8e49-000000000002", url: "https://example.com/extra" };
  const wire = `<meta>${JSON.stringify({ citations: [citation], retrievedSources: [citation, extra] })}</meta>Original answer`;
  let latest;
  const result = await readChatResponse(byteChunks(wire), (...args) => {
    latest = args[3];
  });
  assert.equal(result.answer, "Original answer");
  assert.deepEqual(result.citations, [citation]);
  assert.deepEqual(latest, [citation, extra]);
  assert.deepEqual(additionalRetrievedSources(result.citations, result.retrievedSources), [extra]);
  assert.deepEqual(additionalRetrievedSources([citation]), []);
  assert.deepEqual(additionalRetrievedSources([citation], [citation, extra, extra, { ...extra, chunkId: citation.chunkId }]), [extra]);
});

test("malformed original search sources are rejected", async () => {
  for (const retrievedSources of [null, {}, [{ ...citation, url: "javascript:alert(1)" }]]) {
    await assert.rejects(readChatResponse(byteChunks(`<meta>${JSON.stringify({ citations: [citation], retrievedSources })}</meta>Answer`), () => {}), /citation metadata/);
  }
});

test("study citation cards name the collection without changing saved links", () => {
  for (const [section, name] of [["bd", "Bible Dictionary"], ["gs", "Guide to the Scriptures"],
    ["jst", "Joseph Smith Translation"], ["tg", "Topical Guide"]]) {
    for (const host of ["www", "beta"]) {
      const saved = { ...citation, source: "church_publication", title: "Study Resources — Faith",
        locator: "Study resource passage",
        url: `https://${host}.churchofjesuschrist.org/study/scriptures/${section}/faith?lang=eng#p3` };
      const display = citationDisplay(saved);
      assert.equal(display.label, name);
      assert.equal(display.title, `${name} — Faith`);
      assert.equal(display.locator, "Study Resources");
      assert.equal(display.url, saved.url);
      assert.equal(saved.title, "Study Resources — Faith");
    }
  }
});

test("citation labels preserve other sources and safely fall back for unrecognized URLs", () => {
  assert.deepEqual(citationDisplay(citation), { ...citation, label: "Scripture" });
  const speech = { ...citation, source: "byu_speech" };
  assert.deepEqual(citationDisplay(speech), { ...speech, label: "BYU Speech" });
  for (const url of ["invalid", "https://example.com/study/scriptures/bd/faith",
    "https://www.churchofjesuschrist.org/study/scriptures/unknown/faith",
    "https://www.churchofjesuschrist.org/study/scriptures/__proto__/faith"]) {
    const saved = { ...citation, source: "church_publication", title: "Study Resources — Faith", url };
    assert.deepEqual(citationDisplay(saved), { ...saved, label: "Study Resources" });
  }
});
