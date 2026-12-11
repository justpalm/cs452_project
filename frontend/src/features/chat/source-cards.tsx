// AI-assisted: see AI-ATTRIBUTION.md
"use client";

import { useState } from "react";
import { ExternalLink, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { additionalRetrievedSources } from "./exchanges";
import type { ChatCitation } from "./read-chat-response";

export function SourceCards({ citations, retrievedSources }: {
  citations: ChatCitation[];
  retrievedSources?: ChatCitation[];
}) {
  const [visibleCount, setVisibleCount] = useState(0);
  const additional = additionalRetrievedSources(citations, retrievedSources);

  function cards(sources: ChatCitation[], offset = 0) {
    return <div className="grid gap-3 sm:grid-cols-2">
      {sources.map((source, index) => (
        <Card key={`${source.chunkId}:${source.url}`} className="bg-study-surface shadow-none ring-study-border">
          <CardContent>
            <p className="mb-2 text-[10px] font-semibold tracking-widest text-study-ink-subtle uppercase">
              {offset + index + 1} / {source.source === "scripture" ? "Scripture" : source.source === "church_publication" ? "Study Resources" : "BYU Speech"}
            </p>
            <a href={source.url} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-start gap-2 text-sm font-semibold leading-6 underline decoration-study-accent-decoration underline-offset-4 hover:text-study-accent-icon">
              {source.title}
              <ExternalLink className="mt-1 size-3 shrink-0" aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <p className="mt-2 text-xs leading-5 text-study-ink-muted">{source.locator}</p>
          </CardContent>
        </Card>
      ))}
    </div>;
  }

  return <>
    {citations.length > 0 && <>
      <h3 className="mt-6 mb-3 text-xs font-semibold tracking-wide">Verified references · {citations.length}</h3>
      {cards(citations)}
    </>}
    {visibleCount > 0 && <>
      <h3 className="mt-6 mb-3 text-xs font-semibold tracking-wide">More from the original search</h3>
      <p className="mb-3 text-xs text-study-ink-muted">Related passages, not additional verified support for the answer.</p>
      {cards(additional.slice(0, visibleCount), citations.length)}
    </>}
    {visibleCount < additional.length && <div className="mt-4">
      <Button type="button" variant="outline" size="sm"
        onClick={() => setVisibleCount((count) => count + 3)}
        className="gap-1.5 border-study-border bg-study-surface text-xs text-study-ink hover:bg-study-surface-hover">
        <Plus className="size-3.5" aria-hidden="true" />
        Show more sources
      </Button>
    </div>}
  </>;
}
