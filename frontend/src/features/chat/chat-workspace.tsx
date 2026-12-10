// AI-assisted: see AI-ATTRIBUTION.md
"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, ArrowUp, BookOpen, ExternalLink, Menu, MessageSquare, Plus, RotateCcw, Scale, Sprout, Square } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { readChatResponse, type ChatCitation } from "./read-chat-response";

type SourceType = "scripture" | "byu_speech" | "church_publication";
type Citation = ChatCitation;
type Exchange = { id: string; question: string; answer: string; citations: Citation[]; kind: "answer" | "insufficient"; sources: SourceType[] };
type Conversation = { id: string; title: string; exchanges: Exchange[] };

const sourceOptions: { id: SourceType; label: string; detail: string }[] = [
  { id: "scripture", label: "Scriptures", detail: "Indexed Standard Works" },
  { id: "byu_speech", label: "BYU Speeches", detail: "Indexed speeches" },
  { id: "church_publication", label: "Gospel Library", detail: "Indexed manuals & addresses" },
];
const exampleQuestion = "How can following Jesus Christ change my heart?";
const storageKey = "gospel-library-ai-conversations-v1";
const emptyConversations: Conversation[] = [{ id: "new", title: "New conversation", exchanges: [] }];
const subscribeToHydration = () => () => {};

function AnswerText({ text }: { text: string }) {
  // Source links belong in the reference cards, not inside the prose. Also
  // handle bracketed scripture locators in answers already saved in this browser.
  const prose = text
    .replace(/\[citation:[^\]]+\]/g, "")
    .replace(/\[(?:[1-4]\s+)?[A-Za-z][A-Za-z .?'-]*\s+\d+:\d+(?:[-?]\d+)?\]/g, "")
    .replace(/[ \t]+([.,;!?])/g, "$1")
    .replace(/([.!?])[ \t]+\./g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  return <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#4b6155]">{prose}</p>;
}

function loadConversations(): Conversation[] {
  if (typeof window === "undefined") return [{ id: "new", title: "New conversation", exchanges: [] }];
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (Array.isArray(saved) && saved.length) return saved as Conversation[];
  } catch { /* Ignore malformed browser history and start safely. */ }
  return [{ id: "new", title: "New conversation", exchanges: [] }];
}

export function ChatWorkspace() {
  // Match the server's empty history until hydration finishes. Browser history
  // must not change the first render or overwrite itself during hydration.
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const [conversations, setConversations] = useState<Conversation[]>(loadConversations);
  const [activeId, setActiveId] = useState("new");
  const [draft, setDraft] = useState("");
  const [selected, setSelected] = useState<SourceType[]>(["scripture", "byu_speech", "church_publication"]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retryQuestion, setRetryQuestion] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const visibleConversations = hydrated ? conversations : emptyConversations;
  const active = visibleConversations.find((conversation) => conversation.id === activeId) ?? visibleConversations[0];
  const canSend = draft.trim().length > 0 && selected.length > 0 && !loading;

  useEffect(() => {
    if (hydrated) localStorage.setItem(storageKey, JSON.stringify(conversations));
  }, [conversations, hydrated]);

  useEffect(() => {
    if (active.exchanges.length) endRef.current?.scrollIntoView({ block: "end" });
  }, [activeId, active.exchanges.length, loading]);

  function openConversation(id: string) {
    setActiveId(id);
    setDraft("");
    setError("");
    setHistoryOpen(false);
    inputRef.current?.focus();
  }
  function newConversation() {
    if (loading) abortRef.current?.abort();
    const empty = conversations.find((conversation) => !conversation.exchanges.length);
    if (empty) return openConversation(empty.id);
    const id = crypto.randomUUID();
    setConversations((current) => [{ id, title: "New conversation", exchanges: [] }, ...current]);
    setActiveId(id);
    setHistoryOpen(false);
  }
  function cancel() {
    abortRef.current?.abort();
  }

  async function send(questionOverride?: string) {
    const question = (questionOverride ?? draft).trim();
    if (!question || !selected.length || loading) return;
    setError("");
    setRetryQuestion(question);
    const exchangeId = crypto.randomUUID();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setConversations((current) => current.map((conversation) => conversation.id === activeId
      ? { ...conversation, title: conversation.exchanges.length ? conversation.title : question,
        exchanges: [...conversation.exchanges, { id: exchangeId, question, answer: "", citations: [], kind: "answer", sources: [...selected] }] }
      : conversation));
    setDraft("");
    try {
      const history = active.exchanges.filter((exchange) => exchange.answer.trim()).flatMap((exchange) => [
        { role: "user" as const, content: exchange.question },
        { role: "assistant" as const, content: exchange.answer },
      ]).slice(-10);
      const response = await fetch("/api/chat", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, sources: selected, history }),
      });
      const contentType = response.headers.get("content-type") ?? "";
      if (!response.ok || contentType.includes("application/json")) {
        const data = await response.json();
        if (response.ok && data.kind === "insufficient") {
          setConversations((current) => current.map((conversation) => conversation.id === activeId
            ? { ...conversation, exchanges: conversation.exchanges.map((exchange) =>
              exchange.id === exchangeId ? { ...exchange, answer: data.answer, citations: [], kind: "insufficient" } : exchange) }
            : conversation));
          return;
        }
        throw new Error(data.error || data.answer || "The response could not be completed");
      }
      if (!response.body) throw new Error("The response stream is unavailable");
      await readChatResponse(response.body, (answer, citations) => {
        setConversations((current) => current.map((conversation) => conversation.id === activeId
          ? { ...conversation, exchanges: conversation.exchanges.map((exchange) =>
            exchange.id === exchangeId ? { ...exchange, answer, citations } : exchange) }
          : conversation));
      });
    } catch (caught) {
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
    <div className="study-workspace min-h-svh bg-[#fafbf9] text-[#243d36] md:grid md:grid-cols-[260px_minmax(0,1fr)]">
      <a href="#study-main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:p-3">Skip to conversation</a>
      <div className="flex items-center justify-between border-b bg-[#edf2ee] p-4 md:hidden">
        <span className="flex items-center gap-2 font-semibold"><BookOpen aria-hidden="true" className="size-5" /> Gospel Library AI</span>
        <Button variant="ghost" aria-label="Toggle conversation history" aria-controls="conversation-sidebar" aria-expanded={historyOpen} onClick={() => setHistoryOpen(!historyOpen)}><Menu aria-hidden="true" /></Button>
      </div>
      <aside id="conversation-sidebar" aria-label="Study sidebar" className={`${historyOpen ? "flex" : "hidden"} flex-col border-r border-[#dce5de] bg-[#edf2ee] p-5 md:sticky md:top-0 md:flex md:h-svh`}>
        <div className="mb-9 hidden items-center gap-3 md:flex">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#254e42] text-white"><BookOpen className="size-5" aria-hidden="true" /></span>
          <span className="text-sm font-semibold leading-5">Gospel Library <span className="block font-normal text-[#5c7066]">AI study workspace</span></span>
        </div>
        <Button onClick={newConversation} className="h-11 w-full justify-start gap-2 bg-[#254e42] px-4 text-white hover:bg-[#1c3c32]"><Plus className="size-4" aria-hidden="true" /> New conversation</Button>
        <nav aria-label="Conversation history" className="mt-8 min-h-0 flex-1 overflow-y-auto">
          <h2 className="mb-3 px-2 text-[11px] font-semibold tracking-[0.14em] text-[#62736a] uppercase">Your conversations</h2>
          <ul className="space-y-1">{visibleConversations.map((conversation) => (
            <li key={conversation.id}><button onClick={() => openConversation(conversation.id)} aria-current={conversation.id === activeId ? "page" : undefined} className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-3 text-left text-sm transition-colors hover:bg-white/70 ${conversation.id === activeId ? "bg-white font-medium shadow-sm" : "text-[#586d62]"}`}>
              <MessageSquare className="size-4 shrink-0" aria-hidden="true" /><span className="truncate">{conversation.title}</span>
            </button></li>
          ))}</ul>
        </nav>
        <div className="mt-8 border-t border-[#d5dfd7] pt-5 text-xs leading-5 text-[#5c7066]">
          <p className="mb-1 font-semibold text-[#354f42]">Saved in this browser</p>
          <p>Conversation history survives refreshes. It is not sent to an account or another device.</p>
          <Link href="/status" className="mt-4 inline-flex underline underline-offset-4">Application status</Link>
        </div>
      </aside>
      <main id="study-main" className="min-w-0" tabIndex={-1}>
        <header className="flex min-h-20 flex-wrap items-center justify-between gap-3 border-b border-[#e4e9e3] px-5 py-4 sm:px-9">
          <div><p className="text-sm font-semibold">Your study space</p><p className="mt-1 text-xs text-[#64746b]">The Book of Mormon and one BYU speech.</p></div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d5dfd2] bg-[#f0f4e9] px-3 py-1.5 text-xs font-medium"><Scale className="size-3.5" aria-hidden="true" /> Grounded · {selected.length > 1 ? "Balanced" : sourceOptions.find((option) => option.id === selected[0])?.label}</span>
        </header>
        <div className="mx-auto flex min-h-[calc(100svh-5rem)] max-w-4xl flex-col px-5 sm:px-9">
          <p className="mt-5 rounded-lg border border-dashed border-[#d8dfd5] px-4 py-3 text-xs leading-5 text-[#647167]">Current corpus: the full Book of Mormon and Dieter F. Uchtdorf&apos;s 2025 BYU speech. The rest of the Standard Works and the BYU Speeches collection are not included.</p>
          {active.exchanges.length === 0 ? (
            <section className="flex flex-1 flex-col justify-center py-12 sm:py-16" aria-labelledby="welcome-title">
              <div className="mb-6 flex size-12 items-center justify-center rounded-2xl border border-[#d7e2d7] bg-[#eef3eb]"><Sprout className="size-6 text-[#527354]" aria-hidden="true" /></div>
              <p className="mb-3 text-[11px] font-semibold tracking-[0.2em] text-[#74816a] uppercase">Welcome to your study space</p>
              <h1 id="welcome-title" className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl">Seek learning.<br /><span className="text-[#6d8068]">By study, and also by faith</span></h1>
              <p className="mt-5 max-w-lg text-sm leading-7 text-[#65746b]">Ask about charity, prayer, joy, sorrow, or Christ&apos;s transforming influence. Answers use only verified passages from the selected retained sources.</p>
              <button onClick={() => { setDraft(exampleQuestion); inputRef.current?.focus(); }} className="mt-8 flex max-w-lg items-center justify-between gap-4 rounded-xl border border-[#dce4d8] bg-white p-5 text-left text-sm leading-6 shadow-sm transition-colors hover:bg-[#f1f5ee]">
                <span><span className="mb-1 block text-[10px] font-semibold tracking-widest text-[#77836c] uppercase">Try the example</span>{exampleQuestion}</span><ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </button>
            </section>
          ) : (
            <section aria-label="Conversation" className="flex-1 space-y-10 py-8">
              <h1 className="sr-only">{active.title}</h1>
              {active.exchanges.map((exchange) => (
                <article key={exchange.id} className="space-y-6">
                  <div className="ml-auto max-w-[90%] rounded-2xl rounded-tr-sm bg-[#e9efea] px-5 py-4"><h2 className="mb-1 text-xs font-semibold text-[#627268]">You</h2><p className="whitespace-pre-wrap break-words text-sm leading-7 [overflow-wrap:anywhere]">{exchange.question}</p></div>
                  <div>
                    <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold"><BookOpen className="size-4" aria-hidden="true" /> Grounded study response</h2>
                    {exchange.answer ? <AnswerText text={exchange.answer} /> : <p className="mt-3 text-sm text-[#6b7568]">{loading && exchange.id === active.exchanges.at(-1)?.id ? "Searching and preparing a response..." : "No response was produced."}</p>}
                    {exchange.citations.length > 0 && (
                      <>
                        <h3 className="mt-6 mb-3 text-xs font-semibold tracking-wide">Verified references · {exchange.citations.length}</h3>
                        <div className="grid gap-3 sm:grid-cols-2">{exchange.citations.map((source, index) => (
                          <Card key={source.chunkId} className="bg-white shadow-none ring-[#dce4d8]"><CardContent>
                            <p className="mb-2 text-[10px] font-semibold tracking-widest text-[#708068] uppercase">{index + 1} / {sourceOptions.find((option) => option.id === source.source)?.label}</p>
                            <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-2 text-sm font-semibold leading-6 underline decoration-[#b2c0ab] underline-offset-4 hover:text-[#567c43]">{source.title}<ExternalLink className="mt-1 size-3 shrink-0" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>
                            <p className="mt-2 text-xs leading-5 text-[#6b786b]">{source.locator}</p>
                          </CardContent></Card>
                        ))}</div>
                      </>
                    )}
                  </div>
                </article>
              ))}
              <div ref={endRef} />
            </section>
          )}
          <div className="pb-6 pt-4">
            {error && <div role="alert" className="mb-3 flex items-center justify-between rounded-lg border border-[#d9cda7] bg-[#fbf7e9] px-3 py-2 text-xs text-[#6d6143]"><span>{error}</span>{retryQuestion && <button type="button" onClick={() => void send(retryQuestion)} className="inline-flex items-center gap-1 font-semibold"><RotateCcw className="size-3" /> Retry</button>}</div>}
            <fieldset className="mb-4"><legend className="mb-2 text-xs font-semibold">Sources for this question</legend>
              <div className="flex flex-wrap gap-2">{sourceOptions.map((source) => (
                <label key={source.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs ${selected.includes(source.id) ? "border-[#b8cbb6] bg-[#eef3e9]" : "border-[#dce4d8] bg-white text-[#647167]"}`}>
                  <input type="checkbox" checked={selected.includes(source.id)} onChange={() => setSelected((current) => current.includes(source.id) ? current.filter((id) => id !== source.id) : [...current, source.id])} className="size-4 accent-[#315b43]" />
                  <span>{source.label}<span className="ml-1 text-[10px] text-[#647167]">· {source.detail}</span></span>
                </label>
              ))}</div>
            </fieldset>
            <form onSubmit={(event) => { event.preventDefault(); void send(); }} className="rounded-2xl border border-[#cad7c7] bg-white p-3 shadow-[0_4px_20px_#314e3410] focus-within:ring-2 focus-within:ring-[#91ab83]">
              <label htmlFor="question" className="sr-only">Your study question</label>
              <textarea ref={inputRef} id="question" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={2000} rows={2} placeholder="What would you like to explore?" aria-describedby="composer-help source-help" onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(); }
              }} className="block max-h-48 min-h-16 w-full resize-y bg-transparent p-2 text-sm leading-6 outline-none placeholder:text-[#849082]" />
              <div className="flex items-center justify-between gap-2 pl-2">
                <span className="flex items-center gap-1.5 text-xs text-[#5e705e]"><Scale className="size-3.5" aria-hidden="true" /> {selected.length === 2 ? "Balanced" : "Source-filtered"} <span className="hidden text-[#859080] sm:inline">· Verified passages</span></span>
                {loading ? <Button type="button" onClick={cancel} aria-label="Cancel response" className="size-10 rounded-xl bg-[#315b43] text-white hover:bg-[#264a35]"><Square className="size-4" aria-hidden="true" /></Button> :
                  <Button type="submit" disabled={!canSend} aria-label="Send question" className="size-10 rounded-xl bg-[#315b43] text-white hover:bg-[#264a35]"><ArrowUp className="size-5" aria-hidden="true" /></Button>}
              </div>
            </form>
            <p id="source-help" role="status" className="mt-2 text-xs text-[#6d6143]">{selected.length === 0 ? "Select at least one source to send a question." : "Filters affect new replies only; earlier references stay unchanged."}</p>
            <p id="composer-help" className="mt-2 text-[10px] leading-5 text-[#788172]">Enter to send · Shift+Enter for a new line · Up to 2,000 characters · Saved in this browser</p>
          </div>
        </div>
      </main>
    </div>
  );
}
