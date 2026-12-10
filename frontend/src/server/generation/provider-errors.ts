// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";

/** Match only sanitized errors emitted by our three provider adapters. */
export function isOpenAIAuthenticationError(error: unknown): boolean {
  return error instanceof Error && /^(?:OpenAI embedding request|OpenAI generation|Citation screening) failed \(HTTP 401\); no automatic retry$/.test(error.message);
}
