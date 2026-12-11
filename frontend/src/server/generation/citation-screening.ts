// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { citationService } from "../citations/service.ts";
import type { ScriptureReference } from "../citations/scripture-strategy.ts";
import type { ResolvedPassage } from "../retrieval/application-retrieval.ts";

export const citationScreeningModel = "gpt-4.1-mini";

export type ScreenedCitation = {
  chunkId: string;
  title: string;
  source: "scripture" | "byu_speech" | "church_publication";
  locator: string;
  url: string;
  startUnit: number;
  endUnit: number;
};

type ScreeningClaim = {
  chunkId: string;
  startUnit: number;
  endUnit: number;
};

function evidenceFor(passage: ResolvedPassage): string {
  return passage.units.map((unit) =>
    `${unit.number}: ${unit.text}`).join("\n");
}

export function validateScreeningClaims(
  claims: unknown,
  passages: readonly ResolvedPassage[],
): ScreeningClaim[] {
  if (!claims || typeof claims !== "object" || !("citations" in claims) ||
      !Array.isArray(claims.citations)) {
    throw new RangeError("Citation screening returned an invalid claim set");
  }
  const allowed = new Map(passages.map((passage) => [passage.chunkId, passage]));
  const valid: ScreeningClaim[] = [];
  const seen = new Set<string>();
  for (const claim of claims.citations) {
    if (!claim || typeof claim !== "object") throw new RangeError("Invalid citation claim");
    const chunkId = "chunkId" in claim ? claim.chunkId : null;
    const startUnit = "startUnit" in claim ? claim.startUnit : null;
    const endUnit = "endUnit" in claim ? claim.endUnit : null;
    if (typeof chunkId !== "string" || typeof startUnit !== "number" ||
        typeof endUnit !== "number" || !Number.isSafeInteger(startUnit) ||
        !Number.isSafeInteger(endUnit) || endUnit < startUnit) {
      throw new RangeError("Invalid citation claim fields");
    }
    const passage = allowed.get(chunkId);
    if (!passage) throw new RangeError("Citation claim names an unretrieved chunk");
    const unitNumbers = new Set(passage.units.map((unit) => unit.number));
    if (!unitNumbers.has(startUnit) || !unitNumbers.has(endUnit) ||
        startUnit < passage.contextStartUnit || endUnit > passage.contextEndUnit) {
      throw new RangeError("Citation claim exceeds its retrieved passage context");
    }
    const key = `${chunkId}:${startUnit}:${endUnit}`;
    if (!seen.has(key)) {
      seen.add(key);
      valid.push({ chunkId, startUnit, endUnit });
    }
  }
  return valid;
}

export function buildScreenedCitations(
  claims: readonly ScreeningClaim[],
  passages: readonly ResolvedPassage[],
): ScreenedCitation[] {
  const passagesById = new Map(passages.map((passage) => [passage.chunkId, passage]));
  return claims.map((claim) => {
    const passage = passagesById.get(claim.chunkId);
    if (!passage) throw new RangeError("Screened citation has no retrieved passage");
    let locator: string;
    let url = passage.citation.url;
    if (passage.source === "church_publication") {
      locator = "Study resource passage";
      const anchor = passage.units.find(u => u.number === claim.startUnit)?.anchor;
      const target = new URL(passage.sourceUrl);
      if (anchor) target.hash = anchor;
      url = target.toString();
    } else if (passage.source === "scripture" && passage.citation.kind === "scripture-paragraph") {
      locator = `${passage.title}, paragraphs ${claim.startUnit}-${claim.endUnit}`;
      const anchor = passage.units.find(u => u.number === claim.startUnit)?.anchor;
      if (!anchor) throw new RangeError("Missing verified paragraph anchor");
      url = `${passage.sourceUrl}&id=${anchor}#${anchor}`;
    } else if (passage.source === "scripture") {
      locator = `${passage.title}:${claim.startUnit}${claim.endUnit !== claim.startUnit
        ? `-${claim.endUnit}` : ""}`;
      if (!passage.scriptureCollection || !passage.scriptureBook ||
          !passage.scriptureChapter || !passage.scriptureVerseCount) {
        throw new RangeError("Scripture citation metadata is incomplete");
      }
      url = citationService.build("scripture", {
        reference: {
          collection: passage.scriptureCollection,
          book: passage.scriptureBook as ScriptureReference["book"],
          chapter: passage.scriptureChapter,
          startVerse: claim.startUnit,
          endVerse: claim.endUnit,
        },
        verseCount: passage.scriptureVerseCount,
      });
    } else {
      locator = `${passage.title}, paragraph${claim.endUnit !== claim.startUnit ? "s" : ""} ` +
        `${claim.startUnit}${claim.endUnit !== claim.startUnit ? `-${claim.endUnit}` : ""}`;
      const matchingUnit = passage.units.find((unit) => unit.number === claim.startUnit);
      if (matchingUnit?.anchor) {
        const byuCitation = citationService.build("byu_speech", {
          speechUrl: passage.sourceUrl,
          sectionId: matchingUnit.anchor,
        });
        url = byuCitation.url;
      }
    }
    return { ...claim, title: passage.title, source: passage.source, locator, url };
  });
}

export async function screenCitationClaims(
  apiKey: string,
  question: string,
  answer: string,
  passages: readonly ResolvedPassage[],
  transport: typeof fetch = fetch,
  signal: AbortSignal | null = null,
): Promise<{ answer: string; citations: ScreenedCitation[] }> {
  const evidence = passages.map((passage) =>
    `[citation:${passage.chunkId}] ${passage.title}\n${evidenceFor(passage)}`).join("\n\n");
  const response = await transport("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    redirect: "error",
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(60000)]) : AbortSignal.timeout(60000),
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: citationScreeningModel,
      temperature: 0,
      max_tokens: 300,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content:
          "You are a citation-scope verifier. Use only the numbered evidence units supplied. " +
          "For every answer claim that is supported by evidence, return the smallest whole verse or whole paragraph range " +
          "that directly supports that claim. Never add units outside the evidence. Never invent a chunk ID or range. " +
          "If no evidence supports a claim, omit it. Output only a JSON object: {\"citations\":[{\"chunkId\":\"...\",\"startUnit\":1,\"endUnit\":1}]}. " },
        { role: "user", content:
          `QUESTION:\n${question}\n\nANSWER:\n${answer}\n\nEVIDENCE:\n${evidence}` },
      ],
    }),
  });
  if (!response.ok) throw new Error(`Citation screening failed (HTTP ${response.status}); no automatic retry`);
  const payload = await response.json();
  if (!payload || typeof payload !== "object" || !("choices" in payload) ||
      !Array.isArray(payload.choices) || !payload.choices[0] ||
      typeof payload.choices[0] !== "object" || !("message" in payload.choices[0]) ||
      !payload.choices[0].message || typeof payload.choices[0].message !== "object" ||
      !("content" in payload.choices[0].message) || typeof payload.choices[0].message.content !== "string") {
    throw new Error("Citation screening returned an invalid response");
  }
  let parsed: unknown;
  try { parsed = JSON.parse(payload.choices[0].message.content); }
  catch { throw new Error("Citation screening returned invalid JSON"); }
  const claims = validateScreeningClaims(parsed, passages);
  const citations = buildScreenedCitations(claims, passages);
  const selected = new Set(claims.map((claim) => claim.chunkId));
  const screenedAnswer = answer.replace(/\[citation:([^\]]+)\]/g, (_match, chunkId: string) =>
    selected.has(chunkId) ? `[citation:${chunkId}]` : "");
  const existing = new Set(Array.from(screenedAnswer.matchAll(/\[citation:([^\]]+)\]/g),
    (match) => match[1]));
  const missingMarkers = Array.from(selected).filter((chunkId) => !existing.has(chunkId))
    .map((chunkId) => `[citation:${chunkId}]`).join(" ");
  return {
    answer: `${screenedAnswer.trimEnd()}${missingMarkers ? ` ${missingMarkers}` : ""}`,
    citations,
  };
}
