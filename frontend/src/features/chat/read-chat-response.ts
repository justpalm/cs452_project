// AI-assisted: see AI-ATTRIBUTION.md

export type ChatCitation = {
  chunkId: string;
  title: string;
  source: "scripture" | "byu_speech" | "church_publication";
  locator: string;
  url: string;
};

type ChatResponseMetadata = { citations: ChatCitation[]; retrievedSources?: ChatCitation[]; conversationId?: string };
type ChatResponseUpdate = (answer: string, citations: ChatCitation[], conversationId?: string, retrievedSources?: ChatCitation[]) => void;

const metadataOpen = "<meta>";
const metadataClose = "</meta>";
const maxMetadataLength = 32_768;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseMetadata(json: string): ChatResponseMetadata {
  let value: unknown;
  try { value = JSON.parse(json); } catch { throw new Error("The response citation metadata is invalid."); }
  if (!value || typeof value !== "object" || !("citations" in value) ||
      ![value.citations, "retrievedSources" in value ? value.retrievedSources : []].every((items) =>
      Array.isArray(items) && items.every((citation) =>
        citation && typeof citation === "object" &&
        "chunkId" in citation && typeof citation.chunkId === "string" && uuid.test(citation.chunkId) &&
        "title" in citation && typeof citation.title === "string" && citation.title.trim() &&
        "source" in citation && (citation.source === "scripture" || citation.source === "byu_speech" || citation.source === "church_publication") &&
        "locator" in citation && typeof citation.locator === "string" && citation.locator.trim() &&
        "url" in citation && typeof citation.url === "string" && citation.url.startsWith("https://")))) {
    throw new Error("The response citation metadata is invalid.");
  }
  const conversationId = "conversationId" in value && value.conversationId !== undefined
    ? value.conversationId
    : undefined;
  if (conversationId !== undefined && (typeof conversationId !== "string" || !uuid.test(conversationId))) {
    throw new Error("The response citation metadata is invalid.");
  }
  return {
    citations: value.citations as ChatCitation[],
    retrievedSources: "retrievedSources" in value ? value.retrievedSources as ChatCitation[] : [],
    ...(conversationId ? { conversationId } : {}),
  };
}

export async function readChatResponse(
  body: ReadableStream<Uint8Array>,
  onUpdate: ChatResponseUpdate,
): Promise<{ answer: string; citations: ChatCitation[]; retrievedSources?: ChatCitation[]; conversationId?: string }> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let answer = "";
  let citations: ChatCitation[] = [];
  let conversationId: string | undefined;
  let retrievedSources: ChatCitation[] = [];
  let metadataRead = false;

  function consume(final: boolean) {
    if (!metadataRead) {
      const end = buffer.indexOf(metadataClose);
      if (end < 0) {
        if (final || buffer.length > maxMetadataLength ||
            (!metadataOpen.startsWith(buffer) && !buffer.startsWith(metadataOpen))) {
          throw new Error("The response is missing valid citation metadata.");
        }
        return;
      }
      if (!buffer.startsWith(metadataOpen) || end > maxMetadataLength) {
        throw new Error("The response is missing valid citation metadata.");
      }
      const parsed = parseMetadata(buffer.slice(metadataOpen.length, end));
      citations = parsed.citations;
      retrievedSources = parsed.retrievedSources ?? [];
      conversationId = parsed.conversationId;
      buffer = buffer.slice(end + metadataClose.length);
      metadataRead = true;
    }
    answer += buffer;
    buffer = "";
    onUpdate(answer, citations, conversationId, retrievedSources);
  }

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      buffer += decoder.decode();
      consume(true);
      return { answer, citations, retrievedSources, ...(conversationId ? { conversationId } : {}) };
    }
    buffer += decoder.decode(value, { stream: true });
    consume(false);
  }
}
