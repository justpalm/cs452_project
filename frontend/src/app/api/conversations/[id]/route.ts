// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import "server-only";
import {
  deleteConversation,
  getConversation,
  renameConversation,
} from "@/server/history/conversations";
import { isValidUuid } from "@/server/history/validation";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return Response.json({ error: "Invalid conversation ID" }, { status: 400 });
  }

  try {
    const detail = await getConversation(supabase, user.id, id);
    if (!detail) {
      return Response.json({ error: "Conversation not found" }, { status: 404 });
    }
    return Response.json(detail, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Failed to load conversation" }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return Response.json({ error: "Invalid conversation ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON request" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || !("title" in body)) {
    return Response.json({ error: "Conversation title is required" }, { status: 400 });
  }

  try {
    const updated = await renameConversation(supabase, user.id, id, body.title);
    if (!updated) {
      return Response.json({ error: "Conversation not found" }, { status: 404 });
    }
    return Response.json({ conversation: updated });
  } catch (error) {
    if (error instanceof RangeError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return Response.json({ error: "Failed to rename conversation" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return Response.json({ error: "Invalid conversation ID" }, { status: 400 });
  }

  try {
    const deleted = await deleteConversation(supabase, user.id, id);
    if (!deleted) {
      return Response.json({ error: "Conversation not found" }, { status: 404 });
    }
    return Response.json({ deleted: true, id });
  } catch {
    return Response.json({ error: "Failed to delete conversation" }, { status: 500 });
  }
}
