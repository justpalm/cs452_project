// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { createHash } from "node:crypto";

export const fingerprint = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
export function freeze(value) {
  if (value && typeof value === "object") { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
const ratio = (numerator, denominator) => ({ numerator, denominator, value: denominator ? numerator / denominator : null });
const supported = (passages, ref) => passages.some((p) => p.source === ref.source && p.startUnit <= ref.unit && p.endUnit >= ref.unit);

/** No search/ranking here. A support group accepts ANY alternative; coverage
 * requires ALL groups. These draft reference labels are not exhaustive qrels. */
export function scoreCase(c, result, topK) {
  if (!Number.isSafeInteger(topK) || topK < 1 || topK > 20 ||
      !["answerable", "unsupported-gospel", "unrelated"].includes(c.category) ||
      !Array.isArray(c.supportGroups) || !Array.isArray(c.usefulSupport) ||
      (c.category === "answerable" ? !c.supportGroups.length || !c.usefulSupport.length : c.supportGroups.length || c.usefulSupport.length) ||
      c.supportGroups.some((g) => !Array.isArray(g) || !g.length) ||
      !["candidates", "abstain"].includes(result.decision) || !Array.isArray(result.passages) ||
      result.passages.length > topK || (result.decision === "abstain" && result.passages.length)) throw new Error("Invalid evaluation case/result");
  const ids = new Set();
  for (const ref of [...c.supportGroups.flat(), ...c.usefulSupport]) {
    if (!c.sources.includes(ref.source) || !Number.isSafeInteger(ref.unit) || ref.unit < 1) throw new Error("Invalid support label");
  }
  for (const p of result.passages) {
    if (typeof p.chunkId !== "string" || !p.chunkId || ids.has(p.chunkId) || !c.sources.includes(p.source) ||
        !Number.isSafeInteger(p.startUnit) || p.startUnit < 1 || !Number.isSafeInteger(p.endUnit) || p.endUnit < p.startUnit ||
        p.integrity !== "verified") throw new Error("Invalid or unverified passage");
    ids.add(p.chunkId);
  }
  const positive = c.category === "answerable";
  const hitGroups = c.supportGroups.filter((g) => g.some((r) => supported(result.passages, r))).length;
  return { id: c.id, category: c.category, decision: result.decision,
    knownUsefulSupportFound: positive ? c.usefulSupport.some((r) => supported(result.passages, r)) : null,
    supportGroups: positive ? ratio(hitGroups, c.supportGroups.length) : null,
    completeSupport: positive ? hitGroups === c.supportGroups.length : null,
    falseRejection: positive ? result.decision === "abstain" : null,
    correctRejection: positive ? null : result.decision === "abstain",
    emptyResults: result.passages.length === 0,
    integrityVerified: result.passages.length,
    // Deliberately no inferred per-passage grade or precision from sparse labels.
    relevance: result.passages.map((p) => ({ chunkId: p.chunkId, grade: null, review: "TODO" })),
    passages: result.passages,
  };
}

export function summarize(reports) {
  const positives = reports.filter((r) => r.category === "answerable");
  const negatives = reports.filter((r) => r.category !== "answerable");
  const handling = (rows) => ratio(rows.filter((r) => r.correctRejection).length, rows.length);
  return {
    knownUsefulSupportAtK: ratio(positives.filter((r) => r.knownUsefulSupportFound).length, positives.length),
    completeSupportAtK: ratio(positives.filter((r) => r.completeSupport).length, positives.length),
    supportGroupRecallAtK: ratio(positives.reduce((n, r) => n + r.supportGroups.numerator, 0), positives.reduce((n, r) => n + r.supportGroups.denominator, 0)),
    falseRejections: ratio(positives.filter((r) => r.falseRejection).length, positives.length),
    correctRejections: handling(negatives),
    gospelCorrectRejections: handling(negatives.filter((r) => r.category === "unsupported-gospel")),
    unrelatedCorrectRejections: handling(negatives.filter((r) => r.category === "unrelated")),
    integrity: { verifiedPassages: reports.reduce((n, r) => n + r.integrityVerified, 0), failed: 0 },
    manualPassageRelevance: { status: "not-reviewed", grades: "0=not useful, 1=partial/background, 2=direct support", precisionAtK: null, review: "TODO" },
    emptyResultCases: reports.filter((r) => r.emptyResults).length,
    quality: reports.some((r) => r.completeSupport === false || r.correctRejection === false || r.falseRejection === true) ? "fail" : "pass",
  };
}

/** One immutable workload (questions, vectors, filters and K) for every approach.
 * Only baseline is shipped. Synthetic tests may inject alternative approaches.
 * resolve must check exact source text/hash and construct checked citations. */
export async function evaluateApproaches({ cases, vectors, topK, approaches, resolve, provenance }) {
  if (!cases.length || vectors.length !== cases.length || !approaches.length ||
      new Set(cases.map((c) => c.id)).size !== cases.length ||
      new Set(approaches.map((a) => a.id)).size !== approaches.length) throw new Error("Invalid evaluation workload");
  const workload = freeze(structuredClone({ cases, vectors, topK, provenance }));
  const workloadHash = fingerprint(workload);
  const reports = [];
  for (const approach of approaches) {
    const rows = [];
    for (const [index, c] of workload.cases.entries()) {
      const input = freeze({ caseId: c.id, question: c.question, embedding: workload.vectors[index], sources: c.sources, limit: topK });
      const result = await approach.search(input);
      const passages = [];
      for (const match of result.matches) passages.push(await resolve(match));
      rows.push(scoreCase(c, { decision: result.decision, passages }, topK));
    }
    reports.push({ schemaVersion: 1, approach: approach.id, workloadHash,
      provenance, topK, execution: "completed", provisional: true, review: "TODO",
      cases: rows, metrics: summarize(rows) });
  }
  return reports;
}
