// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import { redirect } from "next/navigation";
import { ChatWorkspace } from "@/features/chat/chat-workspace";
import type { ConversationDetail, ConversationSummary } from "@/features/chat/types";
import { getConversation, listConversations } from "@/server/history/conversations";
import { isValidUuid } from "@/server/history/validation";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";

type HomeProps = {
  searchParams: Promise<{ c?: string | string[] }>;
};

export default async function Home({ searchParams }: HomeProps) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  const metadataName =
    typeof user.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name.trim()
      : "";
  const displayName = profile?.display_name || metadataName || user.email || "Account";
  const initialTutorialCompleted = Boolean(user.user_metadata?.tutorial_completed_at);

  const params = await searchParams;
  const requestedId = typeof params.c === "string" ? params.c : undefined;

  let initialConversations: ConversationSummary[] = [];
  let initialActiveConversation: ConversationDetail | null = null;
  let initialError = "";

  try {
    initialConversations = await listConversations(supabase, user.id);
    if (
      requestedId &&
      isValidUuid(requestedId) &&
      initialConversations.some((conversation) => conversation.id === requestedId)
    ) {
      initialActiveConversation = await getConversation(supabase, user.id, requestedId);
    }
  } catch {
    initialError = "Could not load saved conversation history.";
  }

  return (
    <ChatWorkspace
      userId={user.id}
      displayName={displayName}
      initialTutorialCompleted={initialTutorialCompleted}
      initialConversations={initialConversations}
      initialActiveConversation={initialActiveConversation}
      initialError={initialError}
    />
  );
}
