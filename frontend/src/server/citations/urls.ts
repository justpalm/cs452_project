// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { citationService } from "./service.ts";
import type { ScriptureReference } from "./scripture-strategy.ts";
import type { ByuCitationInput, ByuCitation } from "./byu-strategy.ts";

export type { ScriptureReference, ByuCitationInput, ByuCitation };

// Compatibility facade: existing callers keep the same signatures and results.
export function buildScriptureUrl(reference: ScriptureReference, verseCount: number): string {
  return citationService.build("scripture", { reference, verseCount });
}

export function buildByuCitation(input: ByuCitationInput): ByuCitation {
  return citationService.build("byu_speech", input);
}
