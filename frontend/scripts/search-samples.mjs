// AI-assisted: see AI-ATTRIBUTION.md
// Explicit CLI prototype, not a production app transport or generated-answer path.
import { parseArgs, isDeepStrictEqual } from "node:util";
import { createHash } from "node:crypto";
import { mkdir, open, readFile, stat } from "node:fs/promises";
import { prepareSampleStorage } from "./import-samples.mjs";
import { loadSampleConfiguration, querySampleDatabase, sampleSearchPreflight } from "./sample-database.mjs";
import { createOpenAIEmbeddingProvider } from "../src/server/ingestion/openai-embeddings.ts";
import { embedQuestions, checkQuestion, sampleSearchSql, checkHostedMatches, questionConfiguration } from "../src/server/retrieval/question-search.ts";
import { evaluationCases } from "../src/server/retrieval/evaluation-cases.mjs";
import { localSamples } from "../src/server/ingestion/samples.ts";
import { resolvePassage } from "../src/server/retrieval/resolve-passage.ts";

async function cachedQueryEmbeddings(questions) {
  const folder = new URL("../../data/retrieval/", import.meta.url);
  const fingerprint = createHash("sha256").update(JSON.stringify({ questions, configurationId: questionConfiguration })).digest("hex");
  const filename = new URL(`queries-${fingerprint}.json`, folder);
  await mkdir(folder, { recursive: true });
  let file;
  try { file = await open(filename, "wx"); }
  catch (error) { if (error.code !== "EEXIST") throw error; }
  if (file) {
    try {
      const result = await embedQuestions(questions, createOpenAIEmbeddingProvider(process.env.OPENAI_API_KEY));
      const artifact = { questions, result, completedAt: new Date().toISOString() };
      await file.writeFile(JSON.stringify(artifact) + "\n");
      await file.sync();
      console.log(`Embedded ${questions.length} questions (${result.usage.total_tokens} provider-reported tokens); cached locally. No passage embeddings changed.`);
      return result.vectors;
    } finally { await file.close(); } // Failed reservations remain; never retry blindly.
  }
  if ((await stat(filename)).size > 2_000_000) throw new Error("Query cache exceeds bound");
  const artifact = JSON.parse(await readFile(filename, "utf8"));
  const result = artifact.result;
  if (!isDeepStrictEqual(artifact.questions, questions) || result?.configurationId !== questionConfiguration ||
      result.execution !== "remote" || result.model !== "text-embedding-3-small" ||
      !Array.isArray(result.vectors) || result.vectors.length !== questions.length) {
    throw new Error("Incomplete/incompatible query cache; no automatic paid retry");
  }
  for (const vector of result.vectors) sampleSearchSql(vector);
  console.log("Reused completed local question-embedding cache; no new embedding request.");
  return result.vectors;
}

async function main() {
  const { values } = parseArgs({ options: { run: { type: "boolean" }, evaluate: { type: "boolean" },
    question: { type: "string" }, source: { type: "string" }, limit: { type: "string" } } });
  if (!values.run) {
    console.log('Use --run --evaluate, or --run --question "Your question" [--source scripture|byu_speech|all] [--limit 3]. New questions incur a small embedding API call.');
    return;
  }
  if (!!values.evaluate === !!values.question || (values.evaluate && (values.source || values.limit))) {
    throw new Error("Choose evaluation or one question, without evaluation overrides");
  }
  const source = values.source ?? "all";
  if (!["scripture", "byu_speech", "all"].includes(source)) throw new Error("Invalid source filter");
  const sources = source === "all" ? ["scripture", "byu_speech"] : [source];
  const limit = values.limit === undefined ? 3 : Number(values.limit);
  const cases = values.evaluate ? evaluationCases : [{ id: "question", question: values.question, sources }];
  for (const c of cases) checkQuestion(c.question);
  // Validate options and all retained inputs before configuration/network/spend.
  sampleSearchSql([1, ...Array(1535).fill(0)], { sources, limit });
  const records = await prepareSampleStorage();
  const parsed = new Map();
  for (const sample of Object.values(localSamples)) parsed.set(sample.publicationId, {
    parsed: await sample.parser.parse(undefined), parserVersion: sample.parser.version, chunker: sample.chunker,
  });
  loadSampleConfiguration({ openai: true });
  const [preflight] = await querySampleDatabase(sampleSearchPreflight);
  if (Number(preflight?.publications) !== 2 || Number(preflight?.chunks) !== 37 ||
      Number(preflight?.active_vectors) !== 37 || preflight?.search_ready !== true) {
    throw new Error("Unexpected hosted sample state; no query embeddings requested");
  }
  const vectors = await cachedQueryEmbeddings(cases.map((c) => c.question));
  const reports = [];
  for (const [i, c] of cases.entries()) {
    const options = { sources: c.sources, limit };
    const rows = await querySampleDatabase(sampleSearchSql(vectors[i], options));
    const matches = checkHostedMatches(rows, records, vectors[i], options);
    const passages = matches.map((match) => resolvePassage(match, parsed.get(match.publication.id)));
    const report = { id: c.id, question: c.question,
      ...(c.expected?.length ? { expectedSupportFound: c.expected.every((e) => passages.some((p) =>
        p.source === e.source && p.startUnit <= e.unit && p.endUnit >= e.unit)) } : {}),
      ...(c.unsupported ? { unsupported: true, note: "No supporting passage expected. Similarity search still returns candidates; automatic answerability detection is not implemented." } : {}),
      passages: passages.map((p) => ({ chunkId: p.chunkId, title: p.title, source: p.source,
        startUnit: p.startUnit, endUnit: p.endUnit, similarity: p.similarity, url: p.citation.url,
        ...(values.evaluate ? {} : { text: p.text }) })) };
    reports.push(report);
    console.log(JSON.stringify(report, null, 2));
  }
  if (values.evaluate) {
    const positives = reports.filter((r) => Object.hasOwn(r, "expectedSupportFound"));
    console.log(`Known-question support: ${positives.filter((r) => r.expectedSupportFound).length}/${positives.length} at top ${limit}. Unsupported control is reported separately, not counted as a retrieval pass.`);
    if (positives.some((r) => !r.expectedSupportFound)) process.exitCode = 1;
  }
  console.log("Candidate passages only; no LLM answer generated. Hosted corpus and original embedding artifact unchanged.");
}
main().catch((error) => {
  console.error("Sample search stopped; no automatic retry. Check local configuration, query-cache reservation, migration state and offline checks.");
  if (error instanceof Error && /^OpenAI embedding request failed \(HTTP \d{3}\); no automatic retry$/.test(error.message)) console.error(error.message);
  process.exitCode = 1;
});
