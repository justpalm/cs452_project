// AI-assisted: see AI-ATTRIBUTION.md
// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import type { ChatCitation } from "./read-chat-response.ts";
import { citationSourceKey } from "./citation-display.ts";
import type { ChatExchange, PersistedMessage } from "./types.ts";

export const MAX_CONVERSATION_TITLE_LENGTH = 200;
export const MAX_QUESTION_LENGTH = 500;

export function collectExcludedChunkIds(
  exchanges: readonly ChatExchange[],
  question: string,
): string[] {
  const normalized = question.trim();
  if (!normalized) return [];
  const ids = new Set<string>();
  for (const exchange of exchanges) {
    if (exchange.question.trim() !== normalized) continue;
    for (const citation of exchange.citations) {
      ids.add(citation.chunkId);
    }
  }
  return Array.from(ids);
}

export function isQuestionExhausted(
  exchanges: readonly ChatExchange[],
  question: string,
): boolean {
  const normalized = question.trim();
  if (!normalized) return false;
  for (let i = exchanges.length - 1; i >= 0; i--) {
    if (exchanges[i].question.trim() === normalized) {
      return exchanges[i].kind === "insufficient";
    }
  }
  return false;
}

export function deriveTitlePreview(question: string): string {
  const collapsed = question.trim().replace(/\s+/g, " ");
  if (collapsed.length <= MAX_CONVERSATION_TITLE_LENGTH) {
    return collapsed || "New conversation";
  }
  return `${collapsed.slice(0, MAX_CONVERSATION_TITLE_LENGTH - 3).trimEnd()}...`;
}

export function messagesToExchanges(messages: readonly PersistedMessage[]): ChatExchange[] {
  const exchanges: ChatExchange[] = [];
  let pendingUser: PersistedMessage | null = null;

  for (const message of messages) {
    if (message.role === "user") {
      if (pendingUser) {
        exchanges.push({
          id: pendingUser.id,
          question: pendingUser.content,
          answer: "",
          citations: [],
          kind: "answer",
        });
      }
      pendingUser = message;
    } else if (pendingUser) {
      exchanges.push({
        id: pendingUser.id,
        question: pendingUser.content,
        answer: message.content,
        citations: message.citations,
        kind: message.citations.length === 0 ? "insufficient" : "answer",
      });
      pendingUser = null;
    } else {
      exchanges.push({
        id: message.id,
        question: "",
        answer: message.content,
        citations: message.citations,
        kind: message.citations.length === 0 ? "insufficient" : "answer",
      });
    }
  }

  if (pendingUser) {
    exchanges.push({
      id: pendingUser.id,
      question: pendingUser.content,
      answer: "",
      citations: [],
      kind: "answer",
    });
  }

  return exchanges;
}

/** Keep search results separate from citations screened against the answer. */
export function additionalRetrievedSources(
  citations: readonly ChatCitation[],
  retrievedSources: readonly ChatCitation[] = [],
): ChatCitation[] {
  const chunkIds = new Set(citations.map((source) => source.chunkId));
  const sourceKeys = new Set(citations.map(citationSourceKey));
  const urls = new Set(citations.map((source) => source.url));
  return retrievedSources.filter((source) => {
    if (sourceKeys.has(citationSourceKey(source)) || chunkIds.has(source.chunkId) || urls.has(source.url)) return false;
    chunkIds.add(source.chunkId);
    urls.add(source.url);
    return true;
  });
}
