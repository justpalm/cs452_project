// AI-assisted: see AI-ATTRIBUTION.md
// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  BookOpen,
  Check,
  ExternalLink,
  HelpCircle,
  LogOut,
  Menu,
  MessageSquare,
  Pencil,
  Plus,
  RotateCcw,
  Scale,
  Sprout,
  Square,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  collectExcludedChunkIds,
  deriveTitlePreview,
  isQuestionExhausted,
  MAX_CONVERSATION_TITLE_LENGTH,
  MAX_QUESTION_LENGTH,
  messagesToExchanges,
} from "./exchanges";
import { readChatResponse } from "./read-chat-response";
import { ResponseLoadingIndicator } from "./response-loading-indicator";
import { sourceOptions } from "@/lib/source-filters";
import { removeInlineCitations } from "@/lib/answer-text";
import { TutorialModal } from "@/features/tutorial/tutorial-modal";
import {
  readLocalTutorialCompleted,
  writeLocalTutorialCompleted,
} from "@/features/tutorial/tutorial-storage";
import type {
  ChatExchange,
  ConversationDetail,
  ConversationSummary,
  SourceType,
} from "./types";

type ChatWorkspaceProps = {
  userId: string;
  displayName: string;
  initialTutorialCompleted: boolean;
  initialConversations: ConversationSummary[];
  initialActiveConversation: ConversationDetail | null;
  initialError?: string;
};

const starterQuestions = [
  "How can following Jesus Christ change my heart?",
  "What does Moroni 7 teach about charity and pure love?",
  "How can we joyfully receive the Savior when life feels uncertain?",
];

function AnswerText({ text }: { text: string }) {
  return (
    <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-study-ink-body">
      {removeInlineCitations(text)}
    </p>
  );
}

function syncConversationUrl(id: string | null) {
  if (typeof window === "undefined") return;
  const nextUrl = id ? `/?c=${encodeURIComponent(id)}` : "/";
  if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
    window.history.replaceState(null, "", nextUrl);
  }
}

export function ChatWorkspace({
  userId,
  displayName,
  initialTutorialCompleted,
  initialConversations,
  initialActiveConversation,
  initialError = "",
}: ChatWorkspaceProps) {
  const router = useRouter();
  const [conversations, setConversations] = useState<ConversationSummary[]>(initialConversations);
  const [exchangesById, setExchangesById] = useState<Record<string, ChatExchange[]>>(() =>
    initialActiveConversation
      ? {
          [initialActiveConversation.conversation.id]: messagesToExchanges(
            initialActiveConversation.messages,
          ),
        }
      : {},
  );
  const [activeId, setActiveId] = useState<string | null>(
    initialActiveConversation?.conversation.id ?? null,
  );
  const [pendingExchange, setPendingExchange] = useState<ChatExchange | null>(null);
  const [loadingConversationId, setLoadingConversationId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [sidebarError, setSidebarError] = useState("");

  const [draft, setDraft] = useState("");
  const [selected, setSelected] = useState<SourceType[]>(["bofm"]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(!initialTutorialCompleted);
  const [tutorialRunId, setTutorialRunId] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [error, setError] = useState(initialError);
  const [retryRequest, setRetryRequest] = useState<{
    question: string;
    excludeChunkIds?: string[];
  } | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const helpMenuRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const selectedIdRef = useRef<string | null>(activeId);

  const activeConversation = activeId
    ? conversations.find((conversation) => conversation.id === activeId) ?? null
    : null;
  const headerTitle =
    activeConversation?.title ??
    (pendingExchange?.question ? deriveTitlePreview(pendingExchange.question) : "");
  const activeExchanges = activeId
    ? exchangesById[activeId] ?? []
    : pendingExchange
      ? [pendingExchange]
      : [];
  const isFetchingActive = activeId !== null && loadingConversationId === activeId;
  const canSend =
    draft.trim().length > 0 &&
    draft.length <= MAX_QUESTION_LENGTH &&
    selected.length > 0 &&
    !loading &&
    !isFetchingActive;

  useEffect(() => {
    selectedIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    if (!initialActiveConversation && typeof window !== "undefined" && window.location.search) {
      syncConversationUrl(null);
    }
  }, [initialActiveConversation]);

  useEffect(() => {
    if (activeExchanges.length) {
      endRef.current?.scrollIntoView({ block: "end" });
    }
  }, [activeId, activeExchanges.length, loading]);

  useEffect(() => {
    if (editingId) {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [editingId]);

  useEffect(() => {
    if (initialTutorialCompleted) return;
    if (!readLocalTutorialCompleted(userId)) return;
    const timer = window.setTimeout(() => setTutorialOpen(false), 0);
    return () => window.clearTimeout(timer);
  }, [initialTutorialCompleted, userId]);

  useEffect(() => {
    if (!helpOpen) return;
    function handlePointerDown(event: MouseEvent) {
      if (
        helpMenuRef.current &&
        event.target instanceof Node &&
        !helpMenuRef.current.contains(event.target)
      ) {
        setHelpOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setHelpOpen(false);
      }
    }
    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [helpOpen]);

  function dismissTutorial() {
    setTutorialOpen(false);
    writeLocalTutorialCompleted(userId);
    const supabase = createSupabaseBrowserClient();
    void supabase.auth
      .updateUser({
        data: { tutorial_completed_at: new Date().toISOString() },
      })
      .catch(() => {
        // Local per-user completion remains saved even if metadata update fails.
      });
  }

  function replayTutorial() {
    setHelpOpen(false);
    setTutorialRunId((count) => count + 1);
    setTutorialOpen(true);
  }

  async function openConversation(id: string) {
    if (loading) {
      abortRef.current?.abort();
    }
    selectedIdRef.current = id;
    setActiveId(id);
    setPendingExchange(null);
    setDraft("");
    setError("");
    setRetryRequest(null);
    setSidebarError("");
    setEditingId(null);
    setConfirmDeleteId(null);
    setHistoryOpen(false);
    syncConversationUrl(id);

    if (Object.hasOwn(exchangesById, id)) {
      inputRef.current?.focus();
      return;
    }

    setLoadingConversationId(id);
    try {
      const response = await fetch(`/api/conversations/${encodeURIComponent(id)}`, {
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not load conversation.");
      }
      if (selectedIdRef.current !== id) return;
      setExchangesById((current) => ({
        ...current,
        [id]: messagesToExchanges(data.messages ?? []),
      }));
    } catch (caught) {
      if (selectedIdRef.current === id) {
        setError(caught instanceof Error ? caught.message : "Could not load conversation.");
      }
    } finally {
      setLoadingConversationId((current) => (current === id ? null : current));
      inputRef.current?.focus();
    }
  }

  function newConversation() {
    if (loading) {
      abortRef.current?.abort();
    }
    selectedIdRef.current = null;
    setActiveId(null);
    setPendingExchange(null);
    setLoadingConversationId(null);
    setDraft("");
    setError("");
    setRetryRequest(null);
    setSidebarError("");
    setEditingId(null);
    setConfirmDeleteId(null);
    setHistoryOpen(false);
    syncConversationUrl(null);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0 });
    }
    inputRef.current?.focus({ preventScroll: true });
  }

  function cancel() {
    abortRef.current?.abort();
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function startRename(conversation: ConversationSummary) {
    setSidebarError("");
    setConfirmDeleteId(null);
    setEditingId(conversation.id);
    setEditingTitle(conversation.title);
  }

  async function submitRename(id: string) {
    const trimmed = editingTitle.trim();
    if (!trimmed || trimmed.length > MAX_CONVERSATION_TITLE_LENGTH) {
      setSidebarError(`Title must contain 1-${MAX_CONVERSATION_TITLE_LENGTH} characters.`);
      return;
    }
    setSidebarError("");
    setRenamingId(id);
    try {
      const response = await fetch(`/api/conversations/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not rename conversation.");
      }
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === id ? { ...conversation, title: data.conversation.title } : conversation,
        ),
      );
      setEditingId(null);
    } catch (caught) {
      setSidebarError(caught instanceof Error ? caught.message : "Could not rename conversation.");
    } finally {
      setRenamingId(null);
    }
  }

  async function confirmDelete(id: string) {
    setSidebarError("");
    setDeletingId(id);
    if (activeId === id && loading) {
      abortRef.current?.abort();
    }
    try {
      const response = await fetch(`/api/conversations/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not delete conversation.");
      }
      setConversations((current) => current.filter((conversation) => conversation.id !== id));
      setExchangesById((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
      setConfirmDeleteId(null);
      if (editingId === id) setEditingId(null);
      if (activeId === id) {
        selectedIdRef.current = null;
        setActiveId(null);
        setPendingExchange(null);
        setError("");
        setRetryRequest(null);
        syncConversationUrl(null);
      }
    } catch (caught) {
      setSidebarError(caught instanceof Error ? caught.message : "Could not delete conversation.");
    } finally {
      setDeletingId(null);
    }
  }

  async function send(questionOverride?: string, excludeChunkIds?: string[]) {
    const question = (questionOverride ?? draft).trim();
    if (!question || question.length > MAX_QUESTION_LENGTH || !selected.length || loading || isFetchingActive) {
      return;
    }

    const targetConversationId = activeId;
    let assignedConversationId = targetConversationId;
    const exchangeId = crypto.randomUUID();
    const optimisticExchange: ChatExchange = {
      id: exchangeId,
      question,
      answer: "",
      citations: [],
      kind: "answer",
    };

    setError("");
    setRetryRequest({ question, excludeChunkIds });
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);

    if (targetConversationId) {
      setExchangesById((current) => ({
        ...current,
        [targetConversationId]: [...(current[targetConversationId] ?? []), optimisticExchange],
      }));
    } else {
      setPendingExchange(optimisticExchange);
    }
    setDraft("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          sources: selected,
          ...(targetConversationId ? { conversationId: targetConversationId } : {}),
          ...(excludeChunkIds?.length ? { excludeChunkIds } : {}),
        }),
      });

      const contentType = response.headers.get("content-type") ?? "";
      if (!response.ok || contentType.includes("application/json")) {
        const data = await response.json();
        if (response.ok && data.kind === "insufficient") {
          const resolvedId =
            typeof data.conversationId === "string" ? data.conversationId : targetConversationId;
          const completed: ChatExchange = {
            id: exchangeId,
            question,
            answer: data.answer,
            citations: [],
            kind: "insufficient",
          };
          if (!targetConversationId && resolvedId) {
            assignedConversationId = resolvedId;
            selectedIdRef.current = resolvedId;
            setConversations((current) => [
              {
                id: resolvedId,
                title: deriveTitlePreview(question),
                createdAt: new Date().toISOString(),
                conversationType: "balanced",
              },
              ...current,
            ]);
            setExchangesById((current) => ({ ...current, [resolvedId]: [completed] }));
            setPendingExchange(null);
            setActiveId(resolvedId);
            syncConversationUrl(resolvedId);
          } else if (resolvedId) {
            setExchangesById((current) => ({
              ...current,
              [resolvedId]: (current[resolvedId] ?? []).map((exchange) =>
                exchange.id === exchangeId ? completed : exchange,
              ),
            }));
          }
          setRetryRequest(null);
          return;
        }
        throw new Error(data.error || data.answer || "The response could not be completed");
      }

      if (!response.body) {
        throw new Error("The response stream is unavailable");
      }

      await readChatResponse(response.body, (answer, citations, streamConversationId) => {
        if (controller.signal.aborted) return;

        if (!assignedConversationId && streamConversationId) {
          assignedConversationId = streamConversationId;
          selectedIdRef.current = streamConversationId;
          const nextExchange: ChatExchange = {
            id: exchangeId,
            question,
            answer,
            citations,
            kind: "answer",
          };
          setConversations((current) =>
            current.some((item) => item.id === streamConversationId)
              ? current
              : [
                  {
                    id: streamConversationId,
                    title: deriveTitlePreview(question),
                    createdAt: new Date().toISOString(),
                    conversationType: "balanced",
                  },
                  ...current,
                ],
          );
          setExchangesById((current) => ({
            ...current,
            [streamConversationId]: [nextExchange],
          }));
          setPendingExchange(null);
          setActiveId(streamConversationId);
          syncConversationUrl(streamConversationId);
          return;
        }

        if (assignedConversationId) {
          const currentId = assignedConversationId;
          setExchangesById((current) => ({
            ...current,
            [currentId]: (current[currentId] ?? []).map((exchange) =>
              exchange.id === exchangeId ? { ...exchange, answer, citations } : exchange,
            ),
          }));
          return;
        }

        setPendingExchange((current) =>
          current && current.id === exchangeId ? { ...current, answer, citations } : current,
        );
      });
      setRetryRequest(null);
    } catch (caught) {
      if (assignedConversationId === targetConversationId) {
        if (targetConversationId) {
          setExchangesById((current) => ({
            ...current,
            [targetConversationId]: (current[targetConversationId] ?? []).filter(
              (exchange) => exchange.id !== exchangeId,
            ),
          }));
        } else {
          setPendingExchange(null);
        }
      }
      if (caught instanceof DOMException && caught.name === "AbortError") {
        setError("Response cancelled.");
      } else {
        setError(caught instanceof Error ? caught.message : "The response could not be completed.");
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
      inputRef.current?.focus();
    }
  }

  return (
    <div className="study-workspace min-h-svh bg-study-bg text-study-ink md:grid md:grid-cols-[260px_minmax(0,1fr)]">
      <a
        href="#study-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-study-surface focus:p-3 focus:text-study-ink"
      >
        Skip to conversation
      </a>
      <div className="flex items-center justify-between border-b border-study-sidebar-border bg-study-sidebar p-4 md:hidden">
        <span className="flex items-center gap-2 font-serif text-base font-semibold tracking-tight text-study-ink">
          <BookOpen aria-hidden="true" className="size-4 text-study-accent" />
          Gospel Library
          <span className="rounded-md border border-study-surface-tint-border bg-study-surface-tint px-1.5 py-0.5 font-sans text-[10px] font-semibold tracking-wider text-study-accent uppercase">
            AI
          </span>
        </span>
        <Button
          variant="ghost"
          aria-label="Toggle conversation history"
          aria-controls="conversation-sidebar"
          aria-expanded={historyOpen}
          onClick={() => setHistoryOpen(!historyOpen)}
        >
          <Menu aria-hidden="true" />
        </Button>
      </div>
      <aside
        id="conversation-sidebar"
        aria-label="Study sidebar"
        className={`${historyOpen ? "flex" : "hidden"} flex-col border-r border-study-sidebar-border bg-study-sidebar p-5 md:sticky md:top-0 md:flex md:h-svh`}
      >
        <div className="mb-6 hidden items-center gap-2.5 px-1 pt-1 md:flex">
          <BookOpen className="size-5 shrink-0 text-study-accent" aria-hidden="true" />
          <span className="flex items-center gap-2 font-serif text-[17px] leading-none font-semibold tracking-tight text-study-ink">
            Gospel Library
            <span className="rounded-md border border-study-surface-tint-border bg-study-surface-tint px-1.5 py-0.5 font-sans text-[10px] font-semibold tracking-wider text-study-accent uppercase">
              AI
            </span>
          </span>
        </div>
        <Button
          onClick={newConversation}
          className="h-11 w-full justify-start gap-2 bg-study-primary px-4 text-white hover:bg-study-primary-hover"
        >
          <Plus className="size-4" aria-hidden="true" /> New conversation
        </Button>
        <nav aria-label="Conversation history" className="mt-8 min-h-0 flex-1 overflow-y-auto">
          <h2 className="mb-3 px-2 text-[11px] font-semibold tracking-[0.14em] text-study-ink-muted uppercase">
            Your conversations
          </h2>
          {sidebarError && (
            <p
              role="alert"
              className="mb-2 rounded-md border border-[#d9cda7] bg-[#fbf7e9] px-2.5 py-1.5 text-xs text-[#6d6143]"
            >
              {sidebarError}
            </p>
          )}
          {conversations.length === 0 ? (
            <p className="px-2 text-xs text-study-ink-muted">No saved conversations yet.</p>
          ) : (
            <ul className="space-y-1">
              {conversations.map((conversation) => {
                const isActive = conversation.id === activeId;
                const isEditing = editingId === conversation.id;
                const isConfirmingDelete = confirmDeleteId === conversation.id;
                const isBusy =
                  renamingId === conversation.id || deletingId === conversation.id;

                if (isEditing) {
                  return (
                    <li key={conversation.id} className="rounded-lg bg-study-surface p-1.5 shadow-sm">
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          void submitRename(conversation.id);
                        }}
                        className="flex items-center gap-1"
                      >
                        <input
                          ref={renameInputRef}
                          type="text"
                          value={editingTitle}
                          onChange={(event) => setEditingTitle(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Escape") {
                              event.preventDefault();
                              setEditingId(null);
                              setSidebarError("");
                            }
                          }}
                          maxLength={MAX_CONVERSATION_TITLE_LENGTH}
                          disabled={isBusy}
                          aria-label="Rename conversation"
                          className="min-w-0 flex-1 rounded border border-study-input-border bg-study-bg px-2 py-1 text-xs text-study-ink outline-none focus:border-study-accent"
                        />
                        <button
                          type="submit"
                          disabled={isBusy}
                          aria-label="Save title"
                          className="rounded p-1.5 text-study-accent hover:bg-study-surface-tint disabled:opacity-50"
                        >
                          <Check className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setEditingId(null);
                            setSidebarError("");
                          }}
                          aria-label="Cancel rename"
                          className="rounded p-1.5 text-study-ink-muted hover:bg-study-surface-tint disabled:opacity-50"
                        >
                          <X className="size-3.5" aria-hidden="true" />
                        </button>
                      </form>
                    </li>
                  );
                }

                if (isConfirmingDelete) {
                  return (
                    <li
                      key={conversation.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#e3c7c7] bg-[#fbf4f4] px-3 py-2 text-xs text-[#6e3b3b]"
                    >
                      <span className="truncate font-medium">
                        {deletingId === conversation.id ? "Deleting..." : "Delete conversation?"}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void confirmDelete(conversation.id)}
                          aria-label={`Confirm delete ${conversation.title}`}
                          className="rounded bg-[#8c3d3d] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#732f2f] disabled:opacity-50"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                          aria-label="Cancel delete"
                          className="rounded px-2 py-1 text-[11px] font-medium text-study-ink-muted hover:bg-study-surface/80 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </li>
                  );
                }

                return (
                  <li
                    key={conversation.id}
                    className={`group flex items-center gap-1 rounded-lg transition-colors hover:bg-study-surface/70 ${
                      isActive ? "bg-study-surface shadow-sm" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void openConversation(conversation.id)}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm ${
                        isActive ? "font-medium text-study-ink" : "text-study-ink-muted"
                      }`}
                    >
                      <MessageSquare className="size-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{conversation.title}</span>
                    </button>
                    <div
                      className={`flex shrink-0 items-center pr-1.5 transition-opacity ${
                        isActive
                          ? "opacity-100"
                          : "opacity-80 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => startRename(conversation)}
                        aria-label={`Rename ${conversation.title}`}
                        className="rounded p-1.5 text-study-ink-muted hover:bg-study-surface-user hover:text-study-ink"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSidebarError("");
                          setEditingId(null);
                          setConfirmDeleteId(conversation.id);
                        }}
                        aria-label={`Delete ${conversation.title}`}
                        className="rounded p-1.5 text-study-ink-muted hover:bg-[#f5e6e6] hover:text-[#8c3d3d]"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>
        <div className="mt-6 border-t border-study-sidebar-divider pt-4 text-xs leading-5 text-study-ink-muted">
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 truncate font-semibold text-study-ink-strong" title={displayName}>
              {displayName}
            </p>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className="inline-flex shrink-0 items-center gap-1 font-medium text-study-ink-strong underline underline-offset-4 hover:text-study-ink disabled:opacity-50"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
            <span>Signed in</span>
            <Link href="/status" className="underline underline-offset-4 hover:text-study-ink">
              Application status
            </Link>
          </div>
        </div>
      </aside>
      <main id="study-main" className="relative min-w-0" tabIndex={-1}>
        <div className="absolute top-3.5 right-5 z-20 flex items-center gap-2 sm:right-9">
          <div ref={helpMenuRef} className="relative">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-haspopup="menu"
              aria-expanded={helpOpen}
              onClick={() => setHelpOpen((prev) => !prev)}
              className="gap-1.5 border-study-border bg-study-surface text-xs text-study-ink hover:bg-study-surface-hover"
            >
              <HelpCircle className="size-3.5" aria-hidden="true" />
              Help
            </Button>
            {helpOpen && (
              <div
                role="menu"
                aria-label="Help menu"
                className="absolute right-0 z-30 mt-2 w-60 rounded-xl border border-study-border bg-study-surface p-1.5 shadow-lg"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={replayTutorial}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-study-ink transition-colors hover:bg-study-surface-tint"
                >
                  <RotateCcw className="size-3.5 text-study-accent" aria-hidden="true" />
                  Replay tutorial
                </button>
                <p className="mt-1 border-t border-study-border px-3 pt-2 pb-1.5 text-[11px] leading-4 text-study-ink-muted">
                  Tip: Start with 1–2 sources, then expand as new questions arise.
                </p>
              </div>
            )}
          </div>
          <ThemeSwitcher />
        </div>
        <header
          className={`sticky top-0 z-10 flex min-h-16 items-center bg-study-bg/90 pr-36 pl-5 py-3 backdrop-blur-sm transition-colors sm:pr-44 sm:pl-9 ${
            headerTitle ? "border-b border-study-border/70" : ""
          }`}
        >
          <div className="min-w-0 flex-1">
            {headerTitle && (
              <p title={headerTitle} className="truncate text-sm font-medium text-study-ink">
                {headerTitle}
              </p>
            )}
          </div>
        </header>
        <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-4xl flex-col px-5 sm:px-9">
          {isFetchingActive ? (
            <section className="flex flex-1 items-center justify-center py-12" aria-live="polite">
              <p className="text-sm text-study-ink-muted">Loading conversation...</p>
            </section>
          ) : activeExchanges.length === 0 ? (
            <section
              className="flex flex-1 flex-col justify-center py-12 sm:py-16"
              aria-labelledby="welcome-title"
            >
              <div className="mb-6 flex size-12 items-center justify-center rounded-2xl border border-study-surface-tint-border bg-study-surface-tint">
                <Sprout className="size-6 text-study-accent-icon" aria-hidden="true" />
              </div>
              <p className="mb-3 text-[11px] font-semibold tracking-[0.2em] text-study-ink-subtle uppercase">
                Welcome to your study space
              </p>
              <h1
                id="welcome-title"
                className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl"
              >
                Seek learning.
                <br />
                <span className="text-study-ink-subtle">By study, and also by faith</span>
              </h1>
              <p className="mt-5 max-w-lg text-sm leading-7 text-study-ink-muted">
                Ask about charity, prayer, joy, sorrow, or Christ&apos;s transforming influence.
                Answers use only verified passages from the selected retained sources.
              </p>
              <div className="mt-7 max-w-xl">
                <p className="mb-2.5 text-[11px] font-semibold tracking-widest text-study-ink-subtle uppercase">
                  Try asking
                </p>
                <div className="flex flex-wrap gap-2">
                  {starterQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => {
                        setDraft(question);
                        inputRef.current?.focus();
                      }}
                      className="rounded-xl border border-study-border bg-study-surface px-3.5 py-2 text-left text-xs leading-5 text-study-ink shadow-2xs transition-colors hover:border-study-surface-tint-border hover:bg-study-surface-hover"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          ) : (
            <section aria-label="Conversation" className="flex-1 space-y-10 py-8">
              <h1 className="sr-only">{activeConversation?.title ?? "New conversation"}</h1>
              {activeExchanges.map((exchange) => (
                <article key={exchange.id} className="space-y-6">
                  {exchange.question && (
                    <div className="ml-auto max-w-[90%] rounded-2xl rounded-tr-sm bg-study-surface-user px-5 py-4">
                      <h2 className="mb-1 text-xs font-semibold text-study-ink-muted">You</h2>
                      <p className="whitespace-pre-wrap break-words text-sm leading-7 [overflow-wrap:anywhere]">
                        {exchange.question}
                      </p>
                    </div>
                  )}
                  <div>
                    <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      <BookOpen className="size-4" aria-hidden="true" /> Grounded study response
                    </h2>
                    {exchange.answer ? (
                      <AnswerText text={exchange.answer} />
                    ) : loading ? (
                      <ResponseLoadingIndicator />
                    ) : (
                      <p className="mt-3 text-sm text-study-ink-muted">
                        No response was produced.
                      </p>
                    )}
                    {exchange.citations.length > 0 && (
                      <>
                        <h3 className="mt-6 mb-3 text-xs font-semibold tracking-wide">
                          Verified references · {exchange.citations.length}
                        </h3>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {exchange.citations.map((source, index) => (
                            <Card key={source.chunkId} className="bg-study-surface shadow-none ring-study-border">
                              <CardContent>
                                <p className="mb-2 text-[10px] font-semibold tracking-widest text-study-ink-subtle uppercase">
                                  {index + 1} /{" "}
                                  {source.source === "scripture" ? "Scripture" : source.source === "church_publication" ? "Study Resources" : "BYU Speech"}
                                </p>
                                <a
                                  href={source.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-start gap-2 text-sm font-semibold leading-6 underline decoration-study-accent-decoration underline-offset-4 hover:text-study-accent-icon"
                                >
                                  {source.title}
                                  <ExternalLink className="mt-1 size-3 shrink-0" aria-hidden="true" />
                                  <span className="sr-only"> (opens in a new tab)</span>
                                </a>
                                <p className="mt-2 text-xs leading-5 text-study-ink-muted">
                                  {source.locator}
                                </p>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </>
                    )}
                    {exchange.kind === "answer" &&
                      exchange.answer &&
                      exchange.question &&
                      !isQuestionExhausted(activeExchanges, exchange.question) && (
                        <div className="mt-4">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={loading || isFetchingActive || selected.length === 0}
                            onClick={() =>
                              void send(
                                exchange.question,
                                collectExcludedChunkIds(activeExchanges, exchange.question),
                              )
                            }
                            className="gap-1.5 border-study-border bg-study-surface text-xs text-study-ink hover:bg-study-surface-hover"
                          >
                            <Plus className="size-3.5" aria-hidden="true" />
                            Find more sources
                          </Button>
                        </div>
                      )}
                  </div>
                </article>
              ))}
              <div ref={endRef} />
            </section>
          )}
          <div className="pb-6 pt-4">
            {error && (
              <div
                role="alert"
                className="mb-3 flex items-center justify-between rounded-lg border border-[#d9cda7] bg-[#fbf7e9] px-3 py-2 text-xs text-[#6d6143]"
              >
                <span>{error}</span>
                {retryRequest && (
                  <button
                    type="button"
                    onClick={() => void send(retryRequest.question, retryRequest.excludeChunkIds)}
                    className="inline-flex items-center gap-1 font-semibold"
                  >
                    <RotateCcw className="size-3" /> Retry
                  </button>
                )}
              </div>
            )}
            <fieldset className="mb-3">
              <legend className="sr-only">Selected sources</legend>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-study-ink-strong">Sources</span>
                {sourceOptions.map((source) => {
                  const isSelected = selected.includes(source.id);
                  return (
                    <button
                      key={source.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        setSelected((current) =>
                          current.includes(source.id)
                            ? current.filter((id) => id !== source.id)
                            : [...current, source.id],
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                        isSelected
                          ? "border-study-surface-tint-border bg-study-surface-tint font-medium text-study-ink"
                          : "border-study-border bg-study-surface text-study-ink-muted hover:text-study-ink"
                      }`}
                    >
                      {isSelected && <Check className="size-3 text-study-accent" aria-hidden="true" />}
                      <span>{source.label}</span>
                    </button>
                  );
                })}
              </div>
              {selected.length === 0 && (
                <p id="source-help" role="status" className="mt-1.5 text-xs text-[#9a5f5f]">
                  Select at least one source to send a question.
                </p>
              )}
              {selected.length > 4 && (
                <p id="source-warning" role="status" className="mt-1.5 text-xs text-[#6d6143]">
                  The larger the text that you search, the less reliable or focused the answers may be.
                </p>
              )}
            </fieldset>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void send();
              }}
              className="rounded-2xl border border-study-input-border bg-study-surface p-3 shadow-[0_4px_20px_var(--study-shadow-color)] focus-within:ring-2 focus-within:ring-study-ring"
            >
              <label htmlFor="question" className="sr-only">
                Your study question
              </label>
              <textarea
                ref={inputRef}
                id="question"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={MAX_QUESTION_LENGTH}
                rows={2}
                placeholder="What would you like to explore?"
                aria-describedby={selected.length === 0 ? "composer-help source-help" : "composer-help"}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    void send();
                  }
                }}
                className="block max-h-48 min-h-16 w-full resize-y bg-transparent p-2 text-sm leading-6 outline-none placeholder:text-study-ink-subtle"
              />
              <div className="flex items-center justify-between gap-2 pl-2">
                <span className="flex items-center gap-1.5 text-xs text-study-ink-muted">
                  <Scale className="size-3.5" aria-hidden="true" />{" "}
                  {selected.length === sourceOptions.length ? "Balanced" : "Source-filtered"}{" "}
                  <span className="hidden text-study-ink-subtle sm:inline">· Verified passages</span>
                </span>
                <div className="flex items-center gap-2.5">
                  <span
                    aria-live="polite"
                    className={`text-[11px] tabular-nums ${
                      draft.length >= MAX_QUESTION_LENGTH - 50
                        ? "font-medium text-[#9a5f5f]"
                        : "text-study-ink-subtle"
                    }`}
                  >
                    {draft.length} / {MAX_QUESTION_LENGTH}
                  </span>
                  {loading ? (
                    <Button
                      type="button"
                      onClick={cancel}
                      aria-label="Cancel response"
                      className="size-10 rounded-xl bg-study-accent text-white hover:bg-study-accent-hover"
                    >
                      <Square className="size-4" aria-hidden="true" />
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      disabled={!canSend}
                      aria-label="Send question"
                      className="size-10 rounded-xl bg-study-accent text-white hover:bg-study-accent-hover"
                    >
                      <ArrowUp className="size-5" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>
            </form>
            <p id="composer-help" className="mt-2 text-[10px] leading-5 text-study-ink-subtle">
              Enter to send · Shift+Enter for a new line · Saved to your account
            </p>
          </div>
        </div>
      </main>
      {tutorialOpen && (
        <TutorialModal
          key={tutorialRunId}
          open={tutorialOpen}
          onComplete={dismissTutorial}
          onSkip={dismissTutorial}
        />
      )}
    </div>
  );
}
