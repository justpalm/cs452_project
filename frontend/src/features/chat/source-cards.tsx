// AI-assisted: see AI-ATTRIBUTION.md
"use client";

import { useState } from "react";
import { ExternalLink, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { groupCitationSources } from "./citation-display";
import { additionalRetrievedSources } from "./exchanges";
import type { ChatCitation } from "./read-chat-response";

export function SourceCards({ citations, retrievedSources }: {
  citations: ChatCitation[];
  retrievedSources?: ChatCitation[];
}) {
  const [visibleCount, setVisibleCount] = useState(0);
  const verified = groupCitationSources(citations);
  const additional = groupCitationSources(additionalRetrievedSources(citations, retrievedSources));

  function cards(sources: ReturnType<typeof groupCitationSources>, offset = 0) {
    return <div className="grid gap-3 sm:grid-cols-2">
      {sources.map((source, index) => (
        <Card key={source.key} className="bg-study-surface shadow-none ring-study-border">
          <CardContent>
            <p className="mb-2 text-[10px] font-semibold tracking-widest text-study-ink-subtle uppercase">
              {offset + index + 1} / {source.label}
            </p>
            <a href={source.url} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-start gap-2 text-sm font-semibold leading-6 underline decoration-study-accent-decoration underline-offset-4 hover:text-study-accent-icon">
              {source.title}
              <ExternalLink className="mt-1 size-3 shrink-0" aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <ul className="mt-2 space-y-1 text-xs leading-5 text-study-ink-muted">
              {source.passages.map((passage, passageIndex) => (
                <li key={`${passage.url}:${passage.locator}`}>
                  <a href={passage.url} target="_blank" rel="noopener noreferrer"
                    className="underline underline-offset-4 hover:text-study-accent-icon">
                    {passage.locator === "Study resource passage" ? `Passage ${passageIndex + 1}` : passage.locator}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>;
  }

  return <>
    {verified.length > 0 && <>
      <h3 className="mt-6 mb-3 text-xs font-semibold tracking-wide">Verified references · {verified.length}</h3>
      {cards(verified)}
    </>}
    {visibleCount > 0 && <>
      <h3 className="mt-6 mb-3 text-xs font-semibold tracking-wide">More from the original search</h3>
      <p className="mb-3 text-xs text-study-ink-muted">Related passages, not additional verified support for the answer.</p>
      {cards(additional.slice(0, visibleCount), verified.length)}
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
