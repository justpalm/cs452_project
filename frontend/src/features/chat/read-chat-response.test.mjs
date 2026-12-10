// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import test from "node:test";
import assert from "node:assert/strict";
import { readChatResponse } from "./read-chat-response.ts";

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
