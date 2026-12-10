// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import type { ConversationType } from "../../features/chat/types.ts";
export { messagesToExchanges } from "../../features/chat/exchanges.ts";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MAX_TITLE_LENGTH = 200;

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function validateConversationTitle(value: unknown): string {
  if (typeof value !== "string") {
    throw new RangeError("Conversation title must be a string");
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_TITLE_LENGTH) {
    throw new RangeError(`Conversation title must contain 1-${MAX_TITLE_LENGTH} characters`);
  }
  return trimmed;
}

export function deriveConversationTitle(question: string): string {
  const collapsed = question.trim().replace(/\s+/g, " ");
  if (!collapsed) {
    throw new RangeError("Question must not be blank");
  }
  if (collapsed.length <= MAX_TITLE_LENGTH) {
    return collapsed;
  }
  return `${collapsed.slice(0, MAX_TITLE_LENGTH - 3).trimEnd()}...`;
}

export function validateConversationType(value: unknown): ConversationType {
  if (value === undefined) return "balanced";
  if (value === "balanced" || value === "research") return value;
  throw new RangeError("Conversation type must be 'balanced' or 'research'");
}

export function deduplicateChunkIds(chunkIds: readonly string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const id of chunkIds) {
    if (!isValidUuid(id)) {
      throw new RangeError("Invalid citation chunk ID");
    }
    if (!seen.has(id)) {
      seen.add(id);
      unique.push(id);
    }
  }
  return unique;
}
