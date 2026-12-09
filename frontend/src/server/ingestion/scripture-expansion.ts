// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { createHash } from "node:crypto";
import { scriptureChunkingStrategy } from "./scripture-chunks.ts";
import { checkEmbeddingInputs } from "./embeddings.ts";
import { checkSourceUnits, checkChunkDrafts, draftFromUnits } from "./units.ts";
import type { SourceUnit, ChunkDraft } from "./types.ts";

function requireValue(condition: unknown, message: string): asserts condition {
  if (!condition) throw new RangeError(message);
}

function object(value: unknown): asserts value is Record<string, unknown> {
  requireValue(value !== null && typeof value === "object" && !Array.isArray(value), "Expected source object");
}

/** Paragraph ordinals are NOT verse/figure numbers. Retain actual source anchors.
 * This is an offline policy proposal, not an assigned production chunker ID.
 */
export function paragraphDrafts(units: readonly SourceUnit[]): ChunkDraft[] {
  const drafts: ChunkDraft[] = [];
  let group: SourceUnit[] = [];
  for (const unit of units) {
    if (group.length && group[0].boundary !== unit.boundary) {
      drafts.push(draftFromUnits(group, "\n\n"));
      group = [];
    }
    group.push(unit);
    if (group.length === 3) {
      drafts.push(draftFromUnits(group, "\n\n"));
      group = [];
    }
  }
  if (group.length) drafts.push(draftFromUnits(group, "\n\n"));
  return drafts;
}

function sourceUnits(value: unknown, path: string): SourceUnit[] {
  requireValue(Array.isArray(value), "Expected source units");
  return value.map((unit) => {
    object(unit);
    requireValue(typeof unit.number === "number" && typeof unit.text === "string" &&
      typeof unit.boundary === "string" &&
      (unit.boundary === path || unit.boundary.startsWith(`${path}#`)) &&
      typeof unit.anchor === "string" && /^(?:p[1-9][0-9]*|closing1|figure1_p[1-9][0-9]*)$/.test(unit.anchor),
    "Invalid source unit or anchor");
    return { number: unit.number, text: unit.text, boundary: unit.boundary, anchor: unit.anchor };
  });
}

// User-approved exclusions, verified against the retained source anchors.
// Do not drop all supplemental prose: JS-H's Cowdery account remains searchable.
const excludedAnchors: Readonly<Record<string, readonly string[]>> = {
  "dc-testament/dc/102": ["p35", "p36", "p37"],
  "dc-testament/dc/127": ["p13"],
  "dc-testament/dc/128": ["p26"],
  "dc-testament/od/1": ["p7", "p8"],
  "dc-testament/od/2": ["closing1", "p12", "p13", "p14", "p15"],
  "pgp/a-of-f/1": ["p14"],
  "ot/mal/4": ["closing1"],
  "nt/rom/16": ["closing1"], "nt/1-cor/16": ["closing1"],
  "nt/2-cor/13": ["closing1"], "nt/gal/6": ["closing1"],
  "nt/eph/6": ["closing1"], "nt/philip/4": ["closing1"],
  "nt/col/4": ["closing1"], "nt/1-thes/5": ["closing1"],
  "nt/2-thes/3": ["closing1"], "nt/1-tim/6": ["closing1"],
  "nt/2-tim/4": ["closing1"], "nt/titus/3": ["closing1"],
  "nt/philem/1": ["closing1"], "nt/heb/13": ["closing1"],
};

export function searchableUnits(units: readonly SourceUnit[], excluded: ReadonlySet<string>): SourceUnit[] {
  const result: SourceUnit[] = [];
  let run = 0;
  let gap = false;
  for (const unit of units) {
    if (excluded.has(unit.anchor!)) {
      gap = true;
      continue;
    }
    if (gap) { run++; gap = false; }
    // Searchable paragraph ordinals are local to this filtered stream; actual
    // HTML anchors remain unchanged. Never join across an excluded passage.
    result.push({ ...unit, number: result.length + 1,
      boundary: `${unit.boundary}:search-run:${run}` });
  }
  if (result.length) checkSourceUnits(result);
  return result;
}

/** Pure offline plan: never constructs database rows or calls an embedding provider. */
export function planScriptureExpansion(value: unknown) {
  object(value);
  requireValue(value.format === "scripture-collection-v1" && Array.isArray(value.pages) && value.pages.length,
    "Expected collected scripture pages");
  const seen = new Set<string>();
  const pages = value.pages.map((page) => {
    object(page);
    requireValue(typeof page.path === "string" &&
      /^(?:dc-testament|pgp|ot|nt)\/[a-z0-9-]+\/(?:[1-9][0-9]*|fac-[123])$/.test(page.path) &&
      !seen.has(page.path), "Invalid or duplicate source path");
    const path = page.path;
    seen.add(path);
    requireValue(typeof page.title === "string" && page.title.trim() &&
      page.sourceUrl === `https://www.churchofjesuschrist.org/study/scriptures/${path}?lang=eng` &&
      typeof page.htmlSha256 === "string" && /^[0-9a-f]{64}$/.test(page.htmlSha256), "Invalid source metadata");
    const special = path.includes("/od/") || path.includes("/fac-");
    requireValue(page.unitKind === (special ? "paragraph" : "verse"), "Incorrect unit semantics");
    const units = sourceUnits(page.units, path);
    checkSourceUnits(units);
    const supplements = sourceUnits(page.supplements, path);
    if (supplements.length) {
      requireValue(!special, "Unexpected supplemental paragraph stream");
      checkSourceUnits(supplements);
    }
    const allAnchors = [...units, ...supplements].map((unit) => unit.anchor);
    requireValue(new Set(allAnchors).size === allAnchors.length, "Repeated source anchor");
    const excluded = new Set(excludedAnchors[path] ?? []);
    const searchablePrimary = searchableUnits(units, excluded);
    const searchableSupplements = searchableUnits(supplements, excluded);
    const excludedUnits = [...units, ...supplements].filter((unit) => excluded.has(unit.anchor!))
      .map((unit) => ({ anchor: unit.anchor, reason: "signature, sign-off, historical closing note or publication label" }));
    const streams = [];
    if (searchablePrimary.length) streams.push({ kind: page.unitKind, units: searchablePrimary });
    if (searchableSupplements.length) streams.push({ kind: "paragraph", units: searchableSupplements });
    const chunks = streams.flatMap((stream) => {
      const drafts = stream.kind === "verse"
        ? scriptureChunkingStrategy.chunk(stream.units) : paragraphDrafts(stream.units);
      checkChunkDrafts(stream.units, drafts, "\n\n");
      const tokenCounts = checkEmbeddingInputs(drafts.map((draft) => draft.text), 1);
      return drafts.map((draft, index) => ({
        unitKind: stream.kind,
        ...draft,
        // Exact anchors from the source, not fabricated verse IDs.
        citationUrl: `${page.sourceUrl}&id=${draft.start_anchor}#${draft.start_anchor}`,
        contentHash: createHash("sha256").update(draft.text, "utf8").digest("hex"),
        tokens: tokenCounts[index],
      }));
    });
    return { path, title: page.title, sourceUrl: page.sourceUrl, htmlSha256: page.htmlSha256,
      verses: special ? 0 : searchablePrimary.length,
      paragraphs: (special ? searchablePrimary.length : 0) + searchableSupplements.length,
      excludedUnits, chunks };
  });
  const summary = ["dc-testament", "pgp", "ot", "nt"].map((collection) => {
    const selected = pages.filter((page) => page.path.startsWith(`${collection}/`));
    return { collection, pages: selected.length,
      verses: selected.reduce((sum, page) => sum + page.verses, 0),
      paragraphs: selected.reduce((sum, page) => sum + page.paragraphs, 0),
      excludedParagraphs: selected.reduce((sum, page) => sum + page.excludedUnits.length, 0),
      chunks: selected.reduce((sum, page) => sum + page.chunks.length, 0),
      tokens: selected.reduce((sum, page) => sum + page.chunks.reduce((n, chunk) => n + chunk.tokens, 0), 0) };
  });
  return { status: "offline-plan-not-database-records", planVersion: 2,
    exclusionPolicy: "Exclude signatures/sign-offs, historical closing notes and publication labels from inputs, not retained sources; keep substantive prose and original anchors; do not cross excluded spans",
    embeddingSettings: {
    model: "text-embedding-3-small", dimensions: 1536, maxInputTokens: 8000,
    input: "exact chunk text, two LF separators, no labels or URLs",
  }, paragraphPolicy: "three whole paragraphs, no overlap or section crossing; separate from verse groups; production registry assignment pending",
  summary, pages };
}
