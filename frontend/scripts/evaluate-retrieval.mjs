// AI-assisted: see AI-ATTRIBUTION.md
import { parseArgs } from "node:util";
import { readFile, mkdir, open } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { evaluationSet } from "../src/server/retrieval/evaluation-set.mjs";
import { evaluateApproaches, fingerprint, freeze } from "../src/server/retrieval/evaluation.mjs";
import { searchVectors } from "../src/server/retrieval/vector-search.ts";
import { resolvePassage } from "../src/server/retrieval/resolve-passage.ts";
import { checkQuestion, embedQuestions, questionConfiguration, sampleSearchSql, checkHostedMatches } from "../src/server/retrieval/question-search.ts";
import { localSamples } from "../src/server/ingestion/samples.ts";
import { createOpenAIEmbeddingProvider } from "../src/server/ingestion/openai-embeddings.ts";
import { prepareSampleStorage } from "./sample-fixture.mjs";
import { queryVectors } from "./evaluation-query-cache.mjs";
import { loadDevelopmentConfiguration, queryDevelopmentDatabase, sampleSearchPreflight } from "./development-database.mjs";

const approachId = "baseline-exact-v1";
async function main() {
  const { values } = parseArgs({ options: { run: { type: "boolean" }, split: { type: "string", default: "development" },
    transport: { type: "string", default: "local" }, "embed-new": { type: "boolean" }, "frozen-candidate": { type: "string" } } });
  if (!["development", "held-out"].includes(values.split) || !["local", "hosted"].includes(values.transport)) throw new Error("Invalid split/transport");
  const lock = JSON.parse(await readFile(new URL("../src/server/retrieval/evaluation-set.lock.json", import.meta.url), "utf8"));
  const setHash = fingerprint(evaluationSet);
  if (lock.setHash !== setHash || lock.version !== evaluationSet.version) throw new Error("Frozen label set changed; version and review its lock before any run");
  freeze(evaluationSet);
  // Bind an explicit future held-out run to the complete implemented candidate,
  // not an arbitrary name. No held-out embedding/search occurs during planning.
  const codePaths = ["evaluate-retrieval.mjs", "evaluation-query-cache.mjs", "../src/server/retrieval/evaluation.mjs",
    "../src/server/retrieval/vector-search.ts", "../src/server/retrieval/question-search.ts", "../src/server/retrieval/resolve-passage.ts"];
  const candidateHash = fingerprint(await Promise.all(codePaths.map(async (p) =>
    createHash("sha256").update(await readFile(new URL(p, import.meta.url))).digest("hex"))));
  if (!values.run) {
    console.log(JSON.stringify({ status: "plan-only", approach: approachId, candidateHash, setHash,
      counts: { development: 10, heldOut: 10 }, review: "TODO",
      usage: "--run [--split development] [--transport local|hosted] [--embed-new]. Held-out additionally requires --split held-out --frozen-candidate <candidateHash>, only after freezing a candidate. No held-out search is part of development." }, null, 2));
    return;
  }
  if (values.split === "held-out" && values["frozen-candidate"] !== candidateHash) throw new Error("Held-out requires explicit frozen candidate hash");
  if (values.split !== "held-out" && values["frozen-candidate"]) throw new Error("Frozen candidate acknowledgement is held-out only");
  const cases = evaluationSet.cases.filter((c) => c.split === values.split);
  cases.forEach((c) => checkQuestion(c.question));
  // Existing preflight pins all three original artifacts and rebuilds from the
  // retained sources offline. No re-import, passage embeddings or source fetch.
  const records = await prepareSampleStorage();
  const parsed = new Map();
  for (const sample of Object.values(localSamples)) parsed.set(sample.publicationId, {
    parsed: await sample.parser.parse(undefined), parserVersion: sample.parser.version, chunker: sample.chunker,
  });
  // Validate label locators without querying ANY rankings, including held-out.
  for (const c of evaluationSet.cases) for (const ref of [...c.supportGroups.flat(), ...c.usefulSupport]) {
    const source = [...parsed.values()].find((s) => s.parsed.publication.publication_type === ref.source);
    if (!source?.parsed.units.some((u) => u.number === ref.unit)) throw new Error("Unknown expected source locator");
  }
  if (values.transport === "hosted") {
    loadDevelopmentConfiguration();
    const [state] = await queryDevelopmentDatabase(sampleSearchPreflight);
    if (Number(state?.publications) !== 2 || Number(state?.chunks) !== 37 || Number(state?.active_vectors) !== 37 || state.search_ready !== true) throw new Error("Unexpected hosted sample state");
  }
  const cache = await queryVectors({ questions: cases.map((c) => c.question),
    folder: new URL("../../data/retrieval/", import.meta.url), allowNew: values["embed-new"] === true,
    embed: async (questions) => {
      // Called only after exclusive reservation, only for genuinely absent exact
      // questions. Runtime key use, never inspection/display; no automatic retry.
      loadDevelopmentConfiguration({ openai: true });
      return embedQuestions(questions, createOpenAIEmbeddingProvider(process.env.OPENAI_API_KEY));
    } });
  // Local mode mirrors pgvector float32 storage and query inputs. It is a local
  // exact baseline, not a claim of a hosted request during this run.
  const stored = { publications: records.publications,
    content_chunks: records.content_chunks.map((c) => ({ ...c, embedding: c.embedding.map(Math.fround) })) };
  const provenance = { setVersion: evaluationSet.version, setHash, split: values.split,
    corpus: evaluationSet.corpus, configurationId: questionConfiguration };
  const [report] = await evaluateApproaches({ cases, vectors: cache.vectors, topK: evaluationSet.topK, provenance,
    approaches: [{ id: approachId, search: async ({ embedding, sources, limit }) => {
      const vector = embedding.map(Math.fround);
      const options = { sources, limit };
      const matches = values.transport === "hosted"
        ? checkHostedMatches(await queryDevelopmentDatabase(sampleSearchSql(vector, options)), stored, vector, options)
        : searchVectors(stored, { embedding: vector, configurationId: questionConfiguration, ...options });
      return { decision: "candidates", matches }; // No abstention/threshold invented.
    } }],
    resolve: (match) => {
      const p = resolvePassage(match, parsed.get(match.publication.id));
      return { chunkId: p.chunkId, source: p.source, startUnit: p.startUnit, endUnit: p.endUnit,
        similarity: p.similarity, url: p.citation.url, citationKind: p.citation.kind,
        contentHash: match.chunk.content_hash, integrity: "verified" };
    } });
  const completed = { ...report, candidateHash, transport: values.transport === "local" ? "validated-local-exact-float32" : "hosted-read-only-with-local-parity",
    completedAt: new Date().toISOString(), cache: { reused: cache.reused, newlyEmbedded: cache.newlyEmbedded, receipts: cache.receipts } };
  const folder = new URL(`../../data/retrieval/evaluations/${values.split}/`, import.meta.url);
  await mkdir(folder, { recursive: true });
  const filename = `${approachId}-${randomUUID()}.json`;
  const file = await open(new URL(filename, folder), "wx");
  try { await file.writeFile(JSON.stringify(completed, null, 2) + "\n"); await file.sync(); }
  finally { await file.close(); }
  console.log(JSON.stringify({ execution: report.execution, quality: report.metrics.quality, provisional: true,
    split: values.split, transport: completed.transport, workloadHash: report.workloadHash, candidateHash,
    vectors: { reused: cache.reused, newlyEmbedded: cache.newlyEmbedded }, metrics: report.metrics,
    cases: report.cases.map(({ id, completeSupport, knownUsefulSupportFound, correctRejection }) => ({ id, completeSupport, knownUsefulSupportFound, correctRejection })),
    report: `data/retrieval/evaluations/${values.split}/${filename}`, studentReview: "TODO" }, null, 2));
  process.exitCode = report.metrics.quality === "fail" ? 1 : 0;
}
main().catch((error) => {
  // Raw transport/provider errors can contain credential or payload material.
  console.error(JSON.stringify({ execution: "failed", quality: "not-scored", exit: 2,
    message: "Evaluation stopped; no automatic retry. Check frozen set, explicit held-out gate, retained inputs and query-cache reservations. Raw errors suppressed.",
    ...(error instanceof Error && /^OpenAI embedding request failed \(HTTP \d{3}\); no automatic retry$/.test(error.message) ? { provider: error.message } : {}) }));
  process.exitCode = 2;
});
