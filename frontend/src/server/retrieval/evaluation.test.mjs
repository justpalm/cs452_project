// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { scoreCase, summarize, evaluateApproaches, fingerprint } from "./evaluation.mjs";
import { evaluationSet } from "./evaluation-set.mjs";
import { evaluationCases } from "./evaluation-cases.mjs";
import { queryVectors } from "../../../scripts/evaluation-query-cache.mjs";

const ref = (source, unit) => ({ source, unit });
const question = { id: "synthetic", question: "Synthetic question", category: "answerable",
  sources: ["scripture", "byu_speech"], supportGroups: [[ref("scripture", 2), ref("scripture", 8)], [ref("byu_speech", 4)]],
  usefulSupport: [ref("scripture", 2), ref("scripture", 8), ref("byu_speech", 4)] };
const passage = (chunkId, source, startUnit, endUnit = startUnit) => ({ chunkId, source, startUnit, endUnit, integrity: "verified" });
const score = (c, passages, decision = "candidates") => scoreCase(c, { passages, decision }, 3);
const negative = (id, category = "unsupported-gospel") => ({ ...question, id, category, supportGroups: [], usefulSupport: [] });

test("alternatives count once per group; incomplete support can still be useful", () => {
  const partial = score(question, [passage("alternative", "scripture", 7, 9)]);
  assert.equal(partial.knownUsefulSupportFound, true);
  assert.deepEqual(partial.supportGroups, { numerator: 1, denominator: 2, value: 0.5 });
  assert.equal(partial.completeSupport, false);
  const complete = score(question, [passage("alternative", "scripture", 8), passage("second", "byu_speech", 3, 5)]);
  assert.equal(complete.completeSupport, true);
  assert.equal(complete.supportGroups.numerator, 2);
  assert.ok(complete.relevance.every((r) => r.grade === null && r.review === "TODO"));
});

test("independent aggregate counts include empty output, negatives and false rejection", () => {
  const reports = [
    score(question, [passage("a", "scripture", 8)]), // one of two groups
    score({ ...question, id: "complete" }, [passage("a", "scripture", 2), passage("b", "byu_speech", 4)]),
    score({ ...question, id: "empty" }, []), // failure, not an explicit rejection
    score({ ...question, id: "rejected" }, [], "abstain"),
    score(negative("gospel"), [passage("background", "scripture", 1)]),
    score(negative("unrelated", "unrelated"), [], "abstain"),
  ];
  const m = summarize(reports);
  assert.deepEqual(m.knownUsefulSupportAtK, { numerator: 2, denominator: 4, value: 0.5 });
  assert.deepEqual(m.completeSupportAtK, { numerator: 1, denominator: 4, value: 0.25 });
  assert.deepEqual(m.supportGroupRecallAtK, { numerator: 3, denominator: 8, value: 0.375 });
  assert.equal(m.falseRejections.value, 0.25);
  assert.equal(m.correctRejections.value, 0.5);
  assert.equal(m.gospelCorrectRejections.value, 0);
  assert.equal(m.unrelatedCorrectRejections.value, 1);
  assert.equal(m.emptyResultCases, 3);
  assert.equal(m.integrity.verifiedPassages, 4);
  assert.equal(m.quality, "fail");
  assert.equal(m.manualPassageRelevance.precisionAtK, null);
  assert.equal(summarize([]).completeSupportAtK.value, null);
});

test("no abstention baseline fails negatives even when empty; all conditions can pass", () => {
  assert.equal(summarize([score(negative("empty"), [])]).quality, "fail");
  assert.equal(summarize([score(question, [passage("a", "scripture", 8), passage("b", "byu_speech", 4)]),
    score(negative("negative"), [], "abstain")]).quality, "pass");
});

test("invalid, duplicate, over-K, out-of-filter and unverified passages are execution errors", () => {
  for (const passages of [[{ ...passage("a", "scripture", 2), integrity: "failed" }],
    [passage("a", "scripture", 2), passage("a", "scripture", 8)], [passage("a", "other", 2)],
    [passage("a", "scripture", 3, 2)], Array.from({ length: 4 }, (_, i) => passage(String(i), "scripture", 2))]) {
    assert.throws(() => score(question, passages));
  }
  assert.throws(() => score(question, [passage("a", "scripture", 2)], "abstain"));
});

test("approaches receive identical immutable workload; manifest changes if vectors/filter/K change", async () => {
  const inputs = [];
  const search = async (input) => { inputs.push(input); assert.ok(Object.isFrozen(input.embedding));
    assert.throws(() => input.sources.push("other")); return { decision: "candidates", matches: [] }; };
  const options = { cases: [question], vectors: [[1, 0]], topK: 3,
    approaches: [{ id: "synthetic-a", search }, { id: "synthetic-b", search }], resolve: () => { throw new Error("not called"); }, provenance: { fixture: true } };
  const reports = await evaluateApproaches(options);
  assert.deepEqual(inputs[0], inputs[1]);
  assert.equal(reports[0].workloadHash, reports[1].workloadHash);
  for (const change of [{ vectors: [[0, 1]] }, { topK: 2 }, { cases: [{ ...question, sources: ["byu_speech", "scripture"] }] }]) {
    const [different] = await evaluateApproaches({ ...options, ...change });
    assert.notEqual(different.workloadHash, reports[0].workloadHash);
  }
  await assert.rejects(evaluateApproaches({ ...options, resolve: () => { throw new Error("hash mismatch"); },
    approaches: [{ id: "broken", search: async () => ({ decision: "candidates", matches: [1] }) }] }), /hash mismatch/);
});

test("frozen set has 20 unique draft questions, balanced splits and unchanged legacy expectations", async () => {
  assert.equal(evaluationSet.cases.length, 20);
  assert.equal(new Set(evaluationSet.cases.map((c) => c.question)).size, 20);
  assert.equal(new Set(evaluationSet.cases.map((c) => c.id)).size, 20);
  assert.equal(evaluationSet.review, "TODO");
  assert.deepEqual(["answerable", "unsupported-gospel", "unrelated"].map((type) => evaluationSet.cases.filter((c) => c.category === type).length), [10, 5, 5]);
  for (const split of ["development", "held-out"]) assert.equal(evaluationSet.cases.filter((c) => c.split === split).length, 10);
  for (const legacy of evaluationCases) {
    const current = evaluationSet.cases.find((c) => c.id === legacy.id);
    for (const [key, value] of Object.entries(legacy)) assert.deepEqual(current[key], value);
    assert.equal(current.split, "development");
    assert.deepEqual(current.supportGroups, legacy.expected.map((r) => [r]));
  }
  const lock = JSON.parse(await readFile(new URL("./evaluation-set.lock.json", import.meta.url), "utf8"));
  assert.equal(lock.setHash, fingerprint(evaluationSet));
});

const vector = (axis = 0) => Array.from({ length: 1536 }, (_, i) => i === axis ? 1 : 0);
const artifact = (questions) => ({ questions, result: { vectors: questions.map((_, i) => vector(i)),
  configurationId: 1, execution: "remote", model: "text-embedding-3-small" } });
const cacheName = (questions) => `queries-${fingerprint({ questions, configurationId: 1 })}.json`;
async function tempCache(fn) {
  const directory = await mkdtemp(join(tmpdir(), "retrieval-eval-test-"));
  try { return await fn(pathToFileURL(directory + "/")); }
  finally { await rm(directory, { recursive: true, force: true }); }
}

test("question cache reuses vectors across regrouping and embeds only genuinely missing text once", () => tempCache(async (folder) => {
  const original = JSON.stringify(artifact(["seen one", "seen two"]));
  await writeFile(new URL(cacheName(["seen one", "seen two"]), folder), original);
  let calls = 0;
  const options = { folder, questions: ["seen two", "new", "seen one"], allowNew: true,
    embed: async (questions) => { calls++; assert.deepEqual(questions, ["new"]); return artifact(questions).result; } };
  const first = await queryVectors(options);
  assert.equal(calls, 1);
  assert.equal(first.reused, 2);
  assert.equal(first.newlyEmbedded, 1);
  assert.deepEqual(first.vectors, [vector(1), vector(), vector()]);
  const again = await queryVectors({ ...options, allowNew: false });
  assert.equal(calls, 1);
  assert.deepEqual(again.vectors, first.vectors);
  assert.equal(await readFile(new URL(cacheName(["seen one", "seen two"]), folder), "utf8"), original);
}));

test("missing vectors require opt-in; failed reservations cannot be retried or overwritten", () => tempCache(async (folder) => {
  let calls = 0;
  const options = { folder, questions: ["new"], embed: async () => { calls++; throw new Error("provider failed"); } };
  await assert.rejects(queryVectors(options), /explicit/);
  assert.equal(calls, 0);
  await assert.rejects(queryVectors({ ...options, allowNew: true }), /provider failed/);
  assert.equal(calls, 1);
  assert.equal((await readdir(folder)).length, 1);
  await assert.rejects(queryVectors({ ...options, allowNew: true }));
  assert.equal(calls, 1);
  assert.equal(await readFile(new URL(cacheName(["new"]), folder), "utf8"), "");
}));

test("corrupt completed cache blocks spend rather than silently regenerating", () => tempCache(async (folder) => {
  const invalid = artifact(["old"]); invalid.result.vectors[0] = Array(1536).fill(0);
  await writeFile(new URL(cacheName(["old"]), folder), JSON.stringify(invalid));
  await assert.rejects(queryVectors({ folder, questions: ["new"], allowNew: true,
    embed: () => { assert.fail("must not spend"); } }));
}));

test("held-out run is refused before source/configuration/API access without frozen candidate acknowledgement", () => {
  const result = spawnSync(process.execPath, ["--conditions=react-server",
    fileURLToPath(new URL("../../../scripts/evaluate-retrieval.mjs", import.meta.url)),
    "--run", "--split", "held-out"], { encoding: "utf8", windowsHide: true });
  assert.equal(result.status, 2, result.stderr);
  assert.match(result.stderr, /"execution":"failed"/);
  assert.match(result.stderr, /"quality":"not-scored"/);
});
