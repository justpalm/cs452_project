// AI-assisted: see AI-ATTRIBUTION.md
"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, BookOpen, ExternalLink, FlaskConical, Menu, MessageSquare, Plus, Scale, Sprout } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createMockResponse, exampleQuestion, sourceOptions, type SourceType } from "./mock-response";

type Exchange = { id: string; question: string; response: ReturnType<typeof createMockResponse> };
type Conversation = { id: string; title: string; exchanges: Exchange[] };
const initialConversations: Conversation[] = [
  { id: "new", title: "New conversation", exchanges: [] },
  { id: "example", title: "Finding faith in uncertainty", exchanges: [
    { id: "example-reply", question: exampleQuestion, response: createMockResponse(["scripture", "byu_speech"]) },
  ] },
];

export function ChatWorkspace() {
  const [conversations, setConversations] = useState(initialConversations);
  const [activeId, setActiveId] = useState("new");
  const [draft, setDraft] = useState("");
  const [selected, setSelected] = useState<SourceType[]>(["scripture", "byu_speech"]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const active = conversations.find((conversation) => conversation.id === activeId)!;
  const canSend = draft.trim().length > 0 && selected.length > 0;

  useEffect(() => {
    if (active.exchanges.length) endRef.current?.scrollIntoView({ block: "end" });
  }, [activeId, active.exchanges.length]);

  function openConversation(id: string) {
    setActiveId(id);
    setDraft("");
    setHistoryOpen(false);
    inputRef.current?.focus();
  }
  function newConversation() {
    const empty = conversations.find((conversation) => !conversation.exchanges.length);
    if (empty) return openConversation(empty.id);
    const id = crypto.randomUUID();
    setConversations((current) => [{ id, title: "New conversation", exchanges: [] }, ...current]);
    openConversation(id);
  }
  function send() {
    if (!canSend) return;
    const question = draft.trim();
    const exchange = { id: crypto.randomUUID(), question, response: createMockResponse(selected) };
    setConversations((current) => current.map((conversation) => conversation.id === activeId
      ? { ...conversation, title: conversation.exchanges.length ? conversation.title : question,
        exchanges: [...conversation.exchanges, exchange] }
      : conversation));
    setDraft("");
    inputRef.current?.focus();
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
          <h2 className="mb-3 px-2 text-[11px] font-semibold tracking-[0.14em] text-[#62736a] uppercase">This visit</h2>
          <ul className="space-y-1">{conversations.map((conversation) => (
            <li key={conversation.id}><button onClick={() => openConversation(conversation.id)} aria-current={conversation.id === activeId ? "page" : undefined} className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-3 text-left text-sm transition-colors hover:bg-white/70 ${conversation.id === activeId ? "bg-white font-medium shadow-sm" : "text-[#586d62]"}`}>
              <MessageSquare className="size-4 shrink-0" aria-hidden="true" /><span className="truncate">{conversation.title}</span>
              {conversation.id === "example" && <span className="ml-auto text-[10px] font-normal">DEMO</span>}
            </button></li>
          ))}</ul>
        </nav>
        <div className="mt-8 border-t border-[#d5dfd7] pt-5 text-xs leading-5 text-[#5c7066]">
          <p className="mb-1 font-semibold text-[#354f42]">A temporary study space</p>
          <p>History lasts only until you refresh. No account or saved conversations.</p>
          <Link href="/status" className="mt-4 inline-flex underline underline-offset-4">Application status</Link>
        </div>
      </aside>
      <main id="study-main" className="min-w-0" tabIndex={-1}>
        <header className="flex min-h-20 flex-wrap items-center justify-between gap-3 border-b border-[#e4e9e3] px-5 py-4 sm:px-9">
          <div><p className="text-sm font-semibold">Your study space</p><p className="mt-1 text-xs text-[#64746b]">A question is a good place to begin.</p></div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d5dfd2] bg-[#f0f4e9] px-3 py-1.5 text-xs font-medium"><FlaskConical className="size-3.5" aria-hidden="true" /> Interactive mock</span>
        </header>
        <div className="mx-auto flex min-h-[calc(100svh-5rem)] max-w-4xl flex-col px-5 sm:px-9">
          <p className="mt-5 rounded-lg border border-dashed border-[#d8dfd5] px-4 py-3 text-xs leading-5 text-[#647167]">Prototype only · Fixed example replies, not real search or AI generation. Nothing is saved.</p>
          {active.exchanges.length === 0 ? (
            <section className="flex flex-1 flex-col justify-center py-12 sm:py-16" aria-labelledby="welcome-title">
              <div className="mb-6 flex size-12 items-center justify-center rounded-2xl border border-[#d7e2d7] bg-[#eef3eb]"><Sprout className="size-6 text-[#527354]" aria-hidden="true" /></div>
              <p className="mb-3 text-[11px] font-semibold tracking-[0.2em] text-[#74816a] uppercase">Room for reflection</p>
              <h1 id="welcome-title" className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl">Explore a question.<br /><span className="text-[#6d8068]">Make space for understanding.</span></h1>
              <p className="mt-5 max-w-lg text-sm leading-7 text-[#65746b]">Try a simulated conversation with a summary and references from scriptures and BYU Speeches. Start with the example below, or enter a question of your own.</p>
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
                    <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold"><BookOpen className="size-4" aria-hidden="true" /> Example study response <span className="rounded bg-[#ecf0e5] px-2 py-1 text-[10px] font-medium tracking-wide">MOCK · BALANCED</span></h2>
                    <p className="mt-3 text-xs leading-5 text-[#6b7568]">Fixed faith-and-confidence example, not an answer generated for your question. Follow-ups do not use earlier messages.</p>
                    <h3 className="mt-5 font-serif text-xl">A starting point for reflection</h3>
                    <p className="mt-3 text-sm leading-7 text-[#4b6155]">{exchange.response.summary}</p>
                    <h3 className="mt-6 mb-3 text-xs font-semibold tracking-wide">Example references · {exchange.response.sources.length}</h3>
                    <div className="grid gap-3 sm:grid-cols-2">{exchange.response.sources.map((source, index) => (
                      <Card key={source.type} className="bg-white shadow-none ring-[#dce4d8]"><CardContent>
                        <p className="mb-2 text-[10px] font-semibold tracking-widest text-[#708068] uppercase">{index + 1} / {sourceOptions.find((option) => option.id === source.type)!.label}</p>
                        <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-2 text-sm font-semibold leading-6 underline decoration-[#b2c0ab] underline-offset-4 hover:text-[#567c43]">{source.title}<ExternalLink className="mt-1 size-3 shrink-0" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>
                        <p className="mt-2 text-xs leading-5 text-[#6b786b]">{source.locator}</p>
                      </CardContent></Card>
                    ))}</div>
                    <p className="mt-3 text-[11px] leading-5 text-[#6b7568]">Hand-picked reference links, not retrieved passages. Read the originals in context.</p>
                  </div>
                </article>
              ))}
              <div ref={endRef} />
            </section>
          )}
          <div className="pb-6 pt-4">
            <fieldset className="mb-4"><legend className="mb-2 text-xs font-semibold">Sources for your next example reply</legend>
              <div className="flex flex-wrap gap-2">{sourceOptions.map((source) => (
                <label key={source.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs ${selected.includes(source.id) ? "border-[#b8cbb6] bg-[#eef3e9]" : "border-[#dce4d8] bg-white text-[#647167]"}`}>
                  <input type="checkbox" checked={selected.includes(source.id)} onChange={() => setSelected((current) => current.includes(source.id) ? current.filter((id) => id !== source.id) : [...current, source.id])} className="size-4 accent-[#315b43]" />
                  <span>{source.label}<span className="ml-1 text-[10px] text-[#647167]">· {source.detail}</span></span>
                </label>
              ))}</div>
            </fieldset>
            <form onSubmit={(event) => { event.preventDefault(); send(); }} className="rounded-2xl border border-[#cad7c7] bg-white p-3 shadow-[0_4px_20px_#314e3410] focus-within:ring-2 focus-within:ring-[#91ab83]">
              <label htmlFor="question" className="sr-only">Your study question</label>
              <textarea ref={inputRef} id="question" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={2000} rows={2} placeholder="What would you like to explore?" aria-describedby="composer-help source-help" onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); }
              }} className="block max-h-48 min-h-16 w-full resize-y bg-transparent p-2 text-sm leading-6 outline-none placeholder:text-[#849082]" />
              <div className="flex items-center justify-between gap-2 pl-2">
                <span className="flex items-center gap-1.5 text-xs text-[#5e705e]"><Scale className="size-3.5" aria-hidden="true" /> Balanced <span className="hidden text-[#859080] sm:inline">· Summary + references</span></span>
                <Button type="submit" disabled={!canSend} aria-label="Send question" className="size-10 rounded-xl bg-[#315b43] text-white hover:bg-[#264a35]"><ArrowUp className="size-5" aria-hidden="true" /></Button>
              </div>
            </form>
            <p id="source-help" role="status" className="mt-2 text-xs text-[#6d6143]">{selected.length === 0 ? "Select at least one source to send a question." : "Filters affect new replies only; earlier references stay unchanged."}</p>
            <p id="composer-help" className="mt-2 text-[10px] leading-5 text-[#788172]">Enter to send · Shift+Enter for a new line · Up to 2,000 characters · Refresh clears this visit</p>
          </div>
        </div>
      </main>
    </div>
  );
}
