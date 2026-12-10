// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import type { ChatExchange, PersistedMessage } from "./types.ts";

export const MAX_CONVERSATION_TITLE_LENGTH = 200;
export const MAX_QUESTION_LENGTH = 500;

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
