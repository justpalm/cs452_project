// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { createCitationService } from "./citation-strategy.ts";
import { scriptureCitationStrategy } from "./scripture-strategy.ts";
import { byuCitationStrategy } from "./byu-strategy.ts";

export const citationStrategies = Object.freeze({
  scripture: scriptureCitationStrategy,
  byu_speech: byuCitationStrategy,
});

export const citationService = createCitationService(citationStrategies);
