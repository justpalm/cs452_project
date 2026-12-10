// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ChatCitation } from "../../features/chat/read-chat-response.ts";
import type {
  ConversationDetail,
  ConversationSummary,
  ConversationType,
  PersistedMessage,
} from "../../features/chat/types.ts";
import { resolveCitationsByChunkIds } from "./citation-resolver.ts";
import {
  deduplicateChunkIds,
  deriveConversationTitle,
  isValidUuid,
  validateConversationTitle,
  validateConversationType,
} from "./validation.ts";

type ConversationRow = {
  id: string;
  title: string;
  created_at: string;
  conversation_type: ConversationType;
};

function mapConversationRow(row: ConversationRow): ConversationSummary {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    conversationType: row.conversation_type,
  };
}

export async function listConversations(
  supabase: SupabaseClient,
  userId: string,
): Promise<ConversationSummary[]> {
  const { data, error } = await supabase
    .from("conversations")
    .select("id, title, created_at, conversation_type")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (error) {
    throw new Error("Failed to load conversations");
  }

  return (data ?? []).map((row) => mapConversationRow(row as ConversationRow));
}

export async function createConversation(
  supabase: SupabaseClient,
  userId: string,
  options: { title?: unknown; conversationType?: unknown } = {},
): Promise<ConversationSummary> {
  const title = validateConversationTitle(options.title ?? "New conversation");
  const conversationType = validateConversationType(options.conversationType);

  const { data, error } = await supabase
    .from("conversations")
    .insert({
      user_id: userId,
      title,
      conversation_type: conversationType,
    })
    .select("id, title, created_at, conversation_type")
    .single();

  if (error || !data) {
    throw new Error("Failed to create conversation");
  }

  return mapConversationRow(data as ConversationRow);
}

export async function getConversation(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string,
): Promise<ConversationDetail | null> {
  if (!isValidUuid(conversationId)) {
    throw new RangeError("Invalid conversation ID");
  }

  const { data: convData, error: convError } = await supabase
    .from("conversations")
    .select("id, title, created_at, conversation_type")
    .eq("id", conversationId)
    .eq("user_id", userId)
    .maybeSingle();

  if (convError) {
    throw new Error("Failed to load conversation");
  }
  if (!convData) {
    return null;
  }

  const { data: msgData, error: msgError } = await supabase
    .from("messages")
    .select("id, role, content, created_at, message_index")
    .eq("conversation_id", conversationId)
    .order("message_index", { ascending: true });

  if (msgError) {
    throw new Error("Failed to load conversation messages");
  }

  const msgRows = (msgData ?? []) as {
    id: string;
    role: "user" | "assistant";
    content: string;
    created_at: string;
    message_index: number;
  }[];

  const citationsByMessage = new Map<string, ChatCitation[]>();

  if (msgRows.length > 0) {
    const messageIds = msgRows.map((row) => row.id);
    const { data: citData, error: citError } = await supabase
      .from("citations")
      .select("message_id, chunk_id, citation_order")
      .in("message_id", messageIds)
      .order("citation_order", { ascending: true });

    if (citError) {
      throw new Error("Failed to load message citations");
    }

    const citRows = (citData ?? []) as {
      message_id: string;
      chunk_id: string;
      citation_order: number;
    }[];

    if (citRows.length > 0) {
      const resolvedMap = await resolveCitationsByChunkIds(citRows.map((row) => row.chunk_id));
      for (const row of citRows) {
        const citation = resolvedMap.get(row.chunk_id);
        if (!citation) continue;
        const list = citationsByMessage.get(row.message_id) ?? [];
        list.push(citation);
        citationsByMessage.set(row.message_id, list);
      }
    }
  }

  const messages: PersistedMessage[] = msgRows.map((row) => ({
    id: row.id,
    role: row.role,
    content: row.content,
    createdAt: row.created_at,
    messageIndex: row.message_index,
    citations: citationsByMessage.get(row.id) ?? [],
  }));

  return {
    conversation: mapConversationRow(convData as ConversationRow),
    messages,
  };
}

export async function renameConversation(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string,
  rawTitle: unknown,
): Promise<ConversationSummary | null> {
  if (!isValidUuid(conversationId)) {
    throw new RangeError("Invalid conversation ID");
  }
  const title = validateConversationTitle(rawTitle);

  const { data, error } = await supabase
    .from("conversations")
    .update({ title })
    .eq("id", conversationId)
    .eq("user_id", userId)
    .select("id, title, created_at, conversation_type")
    .maybeSingle();

  if (error) {
    throw new Error("Failed to rename conversation");
  }
  return data ? mapConversationRow(data as ConversationRow) : null;
}

export async function deleteConversation(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string,
): Promise<boolean> {
  if (!isValidUuid(conversationId)) {
    throw new RangeError("Invalid conversation ID");
  }

  const { data, error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error("Failed to delete conversation");
  }
  return Boolean(data);
}

export async function getConversationChatContext(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string,
): Promise<{
  conversationId: string;
  history: { role: "user" | "assistant"; content: string }[];
  nextMessageIndex: number;
} | null> {
  if (!isValidUuid(conversationId)) {
    throw new RangeError("Invalid conversation ID");
  }

  const { data: convData, error: convError } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", conversationId)
    .eq("user_id", userId)
    .maybeSingle();

  if (convError) {
    throw new Error("Failed to verify conversation");
  }
  if (!convData) {
    return null;
  }

  const { data: msgData, error: msgError } = await supabase
    .from("messages")
    .select("role, content, message_index")
    .eq("conversation_id", conversationId)
    .order("message_index", { ascending: true });

  if (msgError) {
    throw new Error("Failed to load conversation history");
  }

  const rows = (msgData ?? []) as { role: "user" | "assistant"; content: string; message_index: number }[];
  const nextMessageIndex = rows.length > 0 ? rows[rows.length - 1].message_index + 1 : 0;

  return {
    conversationId,
    history: rows.map((row) => ({ role: row.role, content: row.content })),
    nextMessageIndex,
  };
}

async function getNextMessageIndex(supabase: SupabaseClient, conversationId: string): Promise<number> {
  const { data, error } = await supabase
    .from("messages")
    .select("message_index")
    .eq("conversation_id", conversationId)
    .order("message_index", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error("Failed to inspect conversation message index");
  }
  return data && typeof data.message_index === "number" ? data.message_index + 1 : 0;
}

export async function persistConversationExchange(
  supabase: SupabaseClient,
  userId: string,
  params: {
    conversationId?: string;
    expectedNextIndex: number;
    question: string;
    answer: string;
    citationChunkIds: readonly string[];
  },
): Promise<{ conversationId: string; userMessageId: string; assistantMessageId: string }> {
  const uniqueChunkIds = deduplicateChunkIds(params.citationChunkIds);
  const trimmedQuestion = params.question.trim();
  const trimmedAnswer = params.answer.trim();
  if (!trimmedQuestion || !trimmedAnswer) {
    throw new RangeError("Persisted question and answer must not be blank");
  }

  let targetConversationId = params.conversationId;
  let createdNewConversation = false;
  let nextIndex = params.expectedNextIndex;

  if (!targetConversationId) {
    const created = await createConversation(supabase, userId, {
      title: deriveConversationTitle(trimmedQuestion),
      conversationType: "balanced",
    });
    targetConversationId = created.id;
    createdNewConversation = true;
    nextIndex = 0;
  }

  let inserted: { id: string; role: "user" | "assistant" }[] | null = null;
  let insertError: { code?: string } | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await supabase
      .from("messages")
      .insert([
        {
          conversation_id: targetConversationId,
          role: "user",
          content: trimmedQuestion,
          message_index: nextIndex,
        },
        {
          conversation_id: targetConversationId,
          role: "assistant",
          content: trimmedAnswer,
          message_index: nextIndex + 1,
        },
      ])
      .select("id, role");

    if (!result.error && result.data?.length === 2) {
      inserted = result.data as { id: string; role: "user" | "assistant" }[];
      insertError = null;
      break;
    }

    insertError = result.error;
    if (result.error?.code === "23505" && !createdNewConversation && attempt === 0) {
      nextIndex = await getNextMessageIndex(supabase, targetConversationId);
      continue;
    }
    break;
  }

  if (insertError || !inserted) {
    if (createdNewConversation) {
      await supabase.from("conversations").delete().eq("id", targetConversationId).eq("user_id", userId);
    }
    throw new Error("Failed to persist conversation messages");
  }

  const userMsg = inserted.find((row) => row.role === "user");
  const assistantMsg = inserted.find((row) => row.role === "assistant");
  if (!userMsg || !assistantMsg) {
    if (createdNewConversation) {
      await supabase.from("conversations").delete().eq("id", targetConversationId).eq("user_id", userId);
    }
    throw new Error("Persisted message roles were incomplete");
  }

  if (uniqueChunkIds.length > 0) {
    const citationRows = uniqueChunkIds.map((chunkId, index) => ({
      message_id: assistantMsg.id,
      chunk_id: chunkId,
      citation_order: index + 1,
    }));
    const { error: citError } = await supabase.from("citations").insert(citationRows);
    if (citError) {
      if (createdNewConversation) {
        await supabase.from("conversations").delete().eq("id", targetConversationId).eq("user_id", userId);
      } else {
        await supabase.from("messages").delete().in("id", [userMsg.id, assistantMsg.id]);
      }
      throw new Error("Failed to persist message citations");
    }
  }

  return {
    conversationId: targetConversationId,
    userMessageId: userMsg.id,
    assistantMessageId: assistantMsg.id,
  };
}
