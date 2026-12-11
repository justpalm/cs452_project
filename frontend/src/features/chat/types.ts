// AI-assisted: see AI-ATTRIBUTION.md
// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import type { ChatCitation } from "./read-chat-response.ts";

export type { SourceFilter as SourceType } from "../../lib/source-filters.ts";
export type ConversationType = "balanced" | "research";

export type ChatExchange = {
  id: string;
  question: string;
  answer: string;
  citations: ChatCitation[];
  retrievedSources?: ChatCitation[];
  kind: "answer" | "insufficient";
};

export type ConversationSummary = {
  id: string;
  title: string;
  createdAt: string;
  conversationType: ConversationType;
};

export type PersistedMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  messageIndex: number;
  citations: ChatCitation[];
};

export type ConversationDetail = {
  conversation: ConversationSummary;
  messages: PersistedMessage[];
};
