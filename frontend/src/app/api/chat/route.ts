// AI-assisted: see AI-ATTRIBUTION.md
// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import "server-only";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { retrieveApplicationPassages } from "@/server/retrieval/application-retrieval";
import { generateGroundedAnswer, type GenerationHistory } from "@/server/generation/grounded-generation";
import { buildScreenedCitations, screenCitationClaims } from "@/server/generation/citation-screening";
import { MAX_QUESTION_LENGTH } from "@/features/chat/exchanges";
import {
  getConversationChatContext,
  persistConversationExchange,
} from "@/server/history/conversations";
import { isValidUuid } from "@/server/history/validation";
import { isOpenAIAuthenticationError } from "@/server/generation/provider-errors";
import { removeInlineCitations } from "@/lib/answer-text";
import type { SourceFilter } from "@/lib/source-filters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON request" }, { status: 400 });
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("question" in body) ||
    !("sources" in body) ||
    typeof body.question !== "string"
  ) {
    return Response.json({ error: "Question and source filters are required" }, { status: 400 });
  }

  const trimmedQuestion = body.question.trim();
  if (body.question.length > MAX_QUESTION_LENGTH || !trimmedQuestion) {
    return Response.json(
      { error: `Question must contain 1-${MAX_QUESTION_LENGTH} characters` },
      { status: 400 },
    );
  }

  const sources = body.sources;
  if (!Array.isArray(sources)) {
    return Response.json({ error: "Invalid source filters" }, { status: 400 });
  }

  const rawExcludeChunkIds =
    "excludeChunkIds" in body && body.excludeChunkIds !== undefined && body.excludeChunkIds !== null
      ? body.excludeChunkIds
      : [];

  if (
    !Array.isArray(rawExcludeChunkIds) ||
    rawExcludeChunkIds.length > 100 ||
    rawExcludeChunkIds.some((id) => !isValidUuid(id))
  ) {
    return Response.json({ error: "Invalid excluded chunk IDs" }, { status: 400 });
  }
  const excludeChunkIds = Array.from(new Set(rawExcludeChunkIds as string[]));

  const rawConversationId =
    "conversationId" in body && body.conversationId !== undefined && body.conversationId !== null
      ? body.conversationId
      : undefined;

  if (rawConversationId !== undefined && !isValidUuid(rawConversationId)) {
    return Response.json({ error: "Invalid conversation ID" }, { status: 400 });
  }

  let history: GenerationHistory = [];
  let expectedNextIndex = 0;

  if (rawConversationId) {
    let context;
    try {
      context = await getConversationChatContext(supabase, user.id, rawConversationId);
    } catch {
      return Response.json({ error: "Failed to load conversation history" }, { status: 500 });
    }
    if (!context) {
      return Response.json({ error: "Conversation not found" }, { status: 404 });
    }
    history = context.history.slice(-10);
    expectedNextIndex = context.nextMessageIndex;
  }

  try {
    const previousUserQuestions = history
      .filter((turn) => turn.role === "user")
      .map((turn) => turn.content);

    const result = await retrieveApplicationPassages(
      trimmedQuestion,
      sources as SourceFilter[],
      previousUserQuestions,
      {
        excludeChunkIds,
        includeHistory: excludeChunkIds.length === 0,
      },
    );

    if (result.insufficient) {
      const message =
        excludeChunkIds.length > 0
          ? "I could not find additional verified passages in the selected sources beyond the ones already shown."
          : "I do not have enough verified support in the selected sources to answer that reliably. " +
            "The available corpus is the Standard Works, Study Resources (excluding maps/photos), and one retained BYU speech, not the full BYU Speeches collection.";

      const persisted = await persistConversationExchange(supabase, user.id, {
        conversationId: rawConversationId,
        expectedNextIndex,
        question: trimmedQuestion,
        answer: message,
        citationChunkIds: [],
      });

      return Response.json({
        kind: "insufficient",
        conversationId: persisted.conversationId,
        answer: message,
        citations: [],
        passages: [],
      });
    }

    const key = process.env.OPENAI_API_KEY;
    if (!key) {
      return Response.json({ error: "OPENAI_API_KEY is not configured locally" }, { status: 503 });
    }

    const answer = await generateGroundedAnswer(
      key,
      trimmedQuestion,
      history,
      result.passages,
      fetch,
      request.signal,
    );
    const screened = await screenCitationClaims(
      key,
      trimmedQuestion,
      answer,
      result.passages,
      fetch,
      request.signal,
    );
    const answerText = removeInlineCitations(screened.answer);

    const persisted = await persistConversationExchange(supabase, user.id, {
      conversationId: rawConversationId,
      expectedNextIndex,
      question: trimmedQuestion,
      answer: answerText,
      citationChunkIds: screened.citations.map((citation) => citation.chunkId),
    });

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            `<meta>${JSON.stringify({
              conversationId: persisted.conversationId,
              citations: screened.citations,
              retrievedSources: buildScreenedCitations(
                result.retrievedPassages.map((passage) => ({
                  chunkId: passage.chunkId,
                  startUnit: passage.startUnit,
                  endUnit: passage.endUnit,
                })),
                result.retrievedPassages,
              ),
            })}</meta>${answerText}`,
          ),
        );
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (isOpenAIAuthenticationError(error)) {
      return Response.json(
        { error: "OpenAI authentication failed. Check the server API key; for local development, restart with npm run dev to use .env.local instead of an inherited key." },
        { status: 503 },
      );
    }
    if (error instanceof RangeError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Error && error.message === "Configure Supabase service access for full-corpus retrieval") {
      return Response.json(
        { error: "SUPABASE_SERVICE_ROLE_KEY is required for server-side full-corpus search." },
        { status: 503 },
      );
    }
    console.error(
      "POST /api/chat failed:",
      error instanceof Error ? (process.env.NODE_ENV === "development" ? error.stack ?? error.message : error.message) : String(error),
    );
    return Response.json(
      { error: "Full-corpus retrieval or generation failed. Check Supabase and model configuration." },
      { status: 503 },
    );
  }
}
