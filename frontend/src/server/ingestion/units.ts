// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import type { ChunkDraft, SourceUnit } from "./types.ts";

/** Shared boundary checks, not a separate validator class. Never repair numbering. */
export function checkSourceUnits(units: readonly SourceUnit[], expectedCount = units?.length): void {
  if (!Array.isArray(units) || !Number.isSafeInteger(expectedCount) || expectedCount < 1 || units.length !== expectedCount) {
    throw new RangeError("Expected complete, nonempty source units");
  }
  const boundaries = new Set<string>();
  let previous: string | undefined;
  units.forEach((unit: SourceUnit, index: number) => {
    if (!unit || unit.number !== index + 1 || typeof unit.text !== "string" ||
        !unit.text.trim() || unit.text !== unit.text.trim() ||
        typeof unit.boundary !== "string" || !unit.boundary.trim() ||
        (unit.anchor !== null && (typeof unit.anchor !== "string" || !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(unit.anchor)))) {
      throw new RangeError("Expected ordered, nonempty units with valid boundaries and anchors");
    }
    if (unit.boundary !== previous) {
      if (boundaries.has(unit.boundary)) throw new RangeError("A boundary cannot reappear later in a publication");
      boundaries.add(unit.boundary);
      previous = unit.boundary;
    }
  });
}

export function draftFromUnits(units: readonly SourceUnit[], separator: string): ChunkDraft {
  return {
    start_unit: units[0].number, end_unit: units[units.length - 1].number,
    start_anchor: units[0].anchor, end_anchor: units[units.length - 1].anchor,
    text: units.map((unit) => unit.text).join(separator),
  };
}

/** Fail if a strategy drops, repeats, changes or crosses source units. */
export function checkChunkDrafts(units: readonly SourceUnit[], drafts: readonly ChunkDraft[], separator: string): void {
  if (!Array.isArray(drafts) || !drafts.length) throw new RangeError("Chunker returned no chunks");
  let next = 1;
  for (const draft of drafts) {
    if (!draft || draft.start_unit !== next || !Number.isSafeInteger(draft.end_unit) ||
        draft.end_unit < next || draft.end_unit > units.length) {
      throw new RangeError("Chunk ranges must cover the source exactly once in order");
    }
    const group = units.slice(next - 1, draft.end_unit);
    const expected = draftFromUnits(group, separator);
    if (group.some((unit) => unit.boundary !== group[0].boundary) ||
        draft.text !== expected.text || draft.start_anchor !== expected.start_anchor || draft.end_anchor !== expected.end_anchor) {
      throw new RangeError("Chunk changed source text/anchors or crossed a boundary");
    }
    next = draft.end_unit + 1;
  }
  if (next !== units.length + 1) throw new RangeError("Chunker omitted final source units");
}
