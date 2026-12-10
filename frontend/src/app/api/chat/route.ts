// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { retrieveApplicationPassages } from "@/server/retrieval/application-retrieval";
import { generateGroundedAnswer, validateHistory } from "@/server/generation/grounded-generation";
import { screenCitationClaims } from "@/server/generation/citation-screening";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch {
    return Response.json({ error: "Invalid JSON request" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || !("question" in body) || !("sources" in body) ||
      typeof body.question !== "string") {
    return Response.json({ error: "Question and source filters are required" }, { status: 400 });
  }
  if (body.question.length > 2000 || !body.question.trim()) {
    return Response.json({ error: "Question must contain 1-2000 characters" }, { status: 400 });
  }
  let history;
  try {
    history = validateHistory("history" in body ? body.history : []);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Invalid history" }, { status: 400 });
  }
  const sources = body.sources;
  if (!Array.isArray(sources) || sources.length < 1 || sources.length > 3 || new Set(sources).size !== sources.length ||
      sources.some((source) => source !== "scripture" && source !== "byu_speech" && source !== "church_publication")) {
    return Response.json({ error: "Choose at least one valid source filter" }, { status: 400 });
  }
  try {
    const previousUserQuestions = history.filter((turn) => turn.role === "user").map((turn) => turn.content);
    const result = await retrieveApplicationPassages(body.question, sources as ("scripture" | "byu_speech" | "church_publication")[], previousUserQuestions);
    if (result.insufficient) {
      const message = "I do not have enough verified support in the selected sources to answer that reliably. " +
        "Only material that has been collected and indexed is searchable; selecting a collection does not mean its entire contents are available.";
      return Response.json({ kind: "insufficient", answer: message, citations: [], passages: [] });
    }
    const key = process.env.OPENAI_API_KEY;
    if (!key) return Response.json({ error: "OPENAI_API_KEY is not configured locally" }, { status: 503 });
    const answer = await generateGroundedAnswer(key, body.question, history, result.passages, fetch, request.signal);
    const screened = await screenCitationClaims(key, body.question, answer, result.passages, fetch, request.signal);
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(`<meta>${JSON.stringify({
          citations: screened.citations,
        })}</meta>${screened.answer}`));
        controller.close();
      },
    });
    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Configure Supabase service access for full-corpus retrieval") {
      return Response.json({ error: "SUPABASE_SERVICE_ROLE_KEY is required for server-side full-corpus search." },
        { status: 503 });
    }
    return Response.json({ error: "Full-corpus retrieval or generation failed. Check Supabase and model configuration." }, { status: 503 });
  }
}
