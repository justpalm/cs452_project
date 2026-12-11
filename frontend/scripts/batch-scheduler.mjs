// AI-assisted: see AI-ATTRIBUTION.md
import { setTimeout as sleep } from "node:timers/promises";

/** Bounded concurrency and rolling-minute request/token admission. No retries.
 * Failure stops new work; already-started requests finish/checkpoint before rejection.
 */
export function validateBatchSchedule(items, {
  concurrency = 2, requestsPerMinute = 60, tokensPerMinute = 100000,
} = {}) {
  if (!Number.isSafeInteger(concurrency) || concurrency < 1 || concurrency > 4 ||
      !Number.isSafeInteger(requestsPerMinute) || requestsPerMinute < 1 ||
      !Number.isSafeInteger(tokensPerMinute) || tokensPerMinute < 1) {
    throw new Error("Use concurrency 1-4 and positive integer request/token limits");
  }
  const costs = items.map(item => item.batch.reduce((sum, input) => sum + input.tokens, 0));
  if (costs.some(cost => !Number.isSafeInteger(cost) || cost < 1 || cost > tokensPerMinute)) {
    throw new Error("Batch token count exceeds the per-minute budget; increase the budget without changing retained batches");
  }
  return { concurrency, requestsPerMinute, tokensPerMinute, costs };
}

export async function runBatches(items, work, options = {}) {
  const { concurrency, requestsPerMinute, tokensPerMinute, costs } = validateBatchSchedule(items, options);
  const { now = () => performance.now(), wait = sleep } = options;
  const controller = new AbortController();
  let cursor = 0, stopped = false, firstError;
  let gate = Promise.resolve();
  let admissions = [];
  // Serialize rate admission, not API execution, so concurrent workers share quotas.
  function admit(tokens) {
    const reservation = gate.then(async () => {
      while (!stopped) {
        const time = now();
        admissions = admissions.filter(entry => time - entry.time < 60000);
        const total = admissions.reduce((sum, entry) => sum + entry.tokens, 0);
        const spacing = admissions.length ? admissions.at(-1).time + 60000 / requestsPerMinute - time : 0;
        const capacity = admissions.length >= requestsPerMinute || total + tokens > tokensPerMinute;
        const delay = Math.max(0, spacing, capacity ? admissions[0].time + 60000 - time : 0);
        if (delay > 0) { await wait(Math.ceil(delay), undefined, { signal: controller.signal }); continue; }
        admissions.push({ time, tokens });
        return true;
      }
      return false;
    });
    gate = reservation.catch(() => {});
    return reservation;
  }
  async function worker() {
    while (!stopped && cursor < items.length) {
      const index = cursor++;
      try {
        if (!await admit(costs[index]) || stopped) return;
        await work(items[index]);
      } catch (error) {
        if (!stopped) firstError = error;
        stopped = true;
        controller.abort();
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  if (stopped) throw firstError;
}

export function embeddingOptions(args) {
  const options = {};
  const names = { concurrency: "concurrency", rpm: "requestsPerMinute", tpm: "tokensPerMinute" };
  const modes = args.filter(arg => arg === "--check" || arg === "--run");
  if (modes.length !== 1) throw new Error("Use --check or --run, optionally --concurrency=2 --rpm=60 --tpm=100000");
  for (const arg of args) {
    if (arg === modes[0]) continue;
    const match = /^--(concurrency|rpm|tpm)=([1-9][0-9]*)$/.exec(arg);
    if (!match || Object.hasOwn(options, names[match[1]])) throw new Error("Invalid or duplicate embedding option");
    options[names[match[1]]] = Number(match[2]);
  }
  if (Object.values(options).some(n => !Number.isSafeInteger(n)) || (options.concurrency ?? 2) > 4) {
    throw new Error("Use concurrency 1-4 and safe positive integer rate limits");
  }
  return { mode: modes[0], options };
}
