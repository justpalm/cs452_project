// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import "server-only";
import { createConversation, listConversations } from "@/server/history/conversations";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const conversations = await listConversations(supabase, user.id);
    return Response.json({ conversations }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Failed to load conversations" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: unknown = {};
  const rawBody = await request.text();
  if (rawBody.trim()) {
    try {
      body = JSON.parse(rawBody);
    } catch {
      return Response.json({ error: "Invalid JSON request" }, { status: 400 });
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json({ error: "Invalid request payload" }, { status: 400 });
    }
  }

  const payload = body as { title?: unknown; conversationType?: unknown };
  try {
    const conversation = await createConversation(supabase, user.id, {
      title: payload.title,
      conversationType: payload.conversationType,
    });
    return Response.json({ conversation }, { status: 201 });
  } catch (error) {
    if (error instanceof RangeError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return Response.json({ error: "Failed to create conversation" }, { status: 500 });
  }
}
