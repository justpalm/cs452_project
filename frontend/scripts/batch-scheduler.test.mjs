// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { runBatches, embeddingOptions } from "./batch-scheduler.mjs";
import { embedCheckpoint, inspectCheckpoints } from "./embed-scripture-expansion.mjs";

const items = (tokens) => tokens.map((tokens, i) => ({ name: `1-${i}`, configurationId: 1,
  batch: [{ chunkId: String(i), configurationId: 1, text: "Source text.", tokens }] }));
function clock() {
  let time = 0;
  return { now: () => time, wait: async ms => { time += ms; } };
}

test("scheduler overlaps at most two requests and refills a free slot", async () => {
  let active = 0, peak = 0;
  const releases = [], started = [];
  const running = runBatches(items([1, 1, 1, 1]), async item => {
    started.push(item.name); peak = Math.max(peak, ++active);
    await new Promise(resolve => releases.push(resolve));
    active--;
  }, clock());
  await setImmediate();
  assert.equal(started.length, 2);
  releases[1](); await setImmediate();
  assert.equal(started.length, 3, "third starts while first is still blocked");
  releases[0](); await setImmediate();
  assert.equal(started.length, 4);
  releases[2](); releases[3](); await running;
  assert.equal(peak, 2);
});

test("request spacing and rolling token budget share one admission gate", async () => {
  const fake = clock(), times = [];
  await runBatches(items([6, 6, 4]), async () => times.push(fake.now()), {
    ...fake, concurrency: 1, requestsPerMinute: 60, tokensPerMinute: 10,
  });
  assert.deepEqual(times, [0, 60000, 61000]);
  const rateClock = clock(), starts = [];
  await runBatches(items([1, 1, 1]), async () => starts.push(rateClock.now()), {
    ...rateClock, concurrency: 1, requestsPerMinute: 2,
  });
  assert.deepEqual(starts, [0, 30000, 60000]);
});

test("failure stops queued work, interrupts rate waits and drains started work", async () => {
  let release, rejectFirst, settled = false;
  const started = [];
  const failure = new Error("synthetic provider failure");
  const running = runBatches(items([1, 1, 1, 1]), async item => {
    started.push(item.name);
    if (item.name === "1-0") await new Promise((_, reject) => { rejectFirst = reject; });
    else await new Promise(resolve => { release = resolve; });
  }, clock());
  const outcome = assert.rejects(running, error => error === failure).then(() => { settled = true; });
  await setImmediate(); rejectFirst(failure); await setImmediate();
  assert.equal(settled, false);
  release(); await outcome;
  assert.deepEqual(started, ["1-0", "1-1"]);

  // Default real timer would otherwise leave this job waiting a full minute.
  await assert.rejects(runBatches(items([1, 1]), async () => { throw failure; }, {
    requestsPerMinute: 1,
  }), error => error === failure);
});

test("invalid limits/CLI options and oversized batches fail before work", async () => {
  for (const options of [{ concurrency: 0 }, { concurrency: 5 }, { requestsPerMinute: 0 }, { tokensPerMinute: 5 }]) {
    await assert.rejects(runBatches(items([6]), () => assert.fail("must not start"), options));
  }
  for (const args of [[], ["--run", "--check"], ["--run", "--concurrency=5"],
    ["--run", "--rpm=0"], ["--run", "--rpm=5", "--rpm=6"], ["--run", "--other=1"]]) {
    assert.throws(() => embeddingOptions(args));
  }
  assert.deepEqual(embeddingOptions(["--run", "--concurrency=1", "--rpm=30", "--tpm=50000"]), {
    mode: "--run", options: { concurrency: 1, requestsPerMinute: 30, tokensPerMinute: 50000 },
  });
});

test("mocked embedding checkpoints survive concurrent failure without replaying successful/uncertain requests", async () => {
  const folder = await mkdtemp(join(tmpdir(), "gospel-checkpoints-"));
  const directory = pathToFileURL(folder + "/");
  const batches = items([3, 3, 3]);
  batches.forEach((item, index) => { item.batch[0].text = `Source ${index}.`; });
  let calls = 0, finishSuccess;
  const provider = { execution: "remote", async embed({ input }) {
    calls++;
    // Filesystem completion order need not match scheduler admission order.
    if (input[0] === batches[1].batch[0].text) throw new Error("synthetic failure");
    await new Promise(resolve => { finishSuccess = resolve; });
    return { model: "text-embedding-3-small", usage: { prompt_tokens: 3, total_tokens: 3 },
      data: [{ index: 0, embedding: Array(1536).fill(0.1) }] };
  } };
  try {
    const running = runBatches(batches, item => embedCheckpoint(item, provider, directory), clock());
    const outcome = assert.rejects(running, /synthetic failure/);
    while (calls < 2) await setImmediate();
    finishSuccess(); await outcome;
    assert.equal(calls, 2);
    const saved = await readFile(new URL("1-0.json", directory));
    await embedCheckpoint(batches[0], provider, directory);
    assert.deepEqual(await readFile(new URL("1-0.json", directory)), saved);
    assert.equal(calls, 2, "completed checkpoint is never re-embedded");
    await assert.rejects(inspectCheckpoints(batches, directory), /Unresolved request reservation/);
    await assert.rejects(embedCheckpoint(batches[1], provider, directory), { code: "EEXIST" });
    assert.equal(calls, 2, "uncertain checkpoint is never retried");
    await writeFile(new URL("1-0.json", directory), "{}");
    await assert.rejects(inspectCheckpoints(batches, directory), /metadata mismatch/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
