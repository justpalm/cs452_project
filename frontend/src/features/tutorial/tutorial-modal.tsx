// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  ExternalLink,
  RotateCcw,
  Scale,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SourceFilter } from "@/lib/source-filters";
import {
  TUTORIAL_SOURCE_OPTIONS,
  TUTORIAL_STEPS,
  type TutorialStep,
} from "./tutorial-steps";

type TutorialModalProps = {
  open: boolean;
  onComplete: () => void;
  onSkip: () => void;
};

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onStoreChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const media = window.matchMedia(REDUCED_MOTION_QUERY);
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
}

function SourceChip({
  label,
  active,
  justTapped,
}: {
  label: string;
  active: boolean;
  justTapped?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors duration-300 ${
        active
          ? "border-study-surface-tint-border bg-study-surface-tint text-study-ink"
          : "border-study-border bg-study-surface text-study-ink-muted"
      } ${justTapped ? "tutorial-anim-tap tutorial-anim-pulse" : ""}`}
    >
      <span
        aria-hidden="true"
        className={`flex size-3.5 items-center justify-center rounded border ${
          active
            ? "border-study-ring bg-study-primary text-white"
            : "border-study-border bg-transparent"
        }`}
      >
        {active && <Check className="size-2.5" />}
      </span>
      <span className="truncate">{label}</span>
    </span>
  );
}

function TutorialStage({
  step,
  reducedMotion,
}: {
  step: TutorialStep;
  reducedMotion: boolean;
}) {
  const [phaseReady, setPhaseReady] = useState(reducedMotion);
  const [citationOpen, setCitationOpen] = useState(reducedMotion);
  const targetPrompt = step.prompt ?? "";
  const [typedCount, setTypedCount] = useState(
    reducedMotion ? targetPrompt.length : 0,
  );

  useEffect(() => {
    if (reducedMotion) return;
    const phaseTimer = window.setTimeout(() => setPhaseReady(true), 480);
    let citationTimer: number | undefined;
    if (step.id === "verify") {
      citationTimer = window.setTimeout(() => setCitationOpen(true), 780);
    }
    return () => {
      window.clearTimeout(phaseTimer);
      if (citationTimer !== undefined) window.clearTimeout(citationTimer);
    };
  }, [reducedMotion, step.id]);

  useEffect(() => {
    if (reducedMotion || !targetPrompt) return;
    let index = 0;
    const startDelay = step.id === "expand" ? 550 : 250;
    let intervalId: number | undefined;

    const startTimer = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        index += 1;
        setTypedCount(index);
        if (index >= targetPrompt.length && intervalId !== undefined) {
          window.clearInterval(intervalId);
        }
      }, 20);
    }, startDelay);

    return () => {
      window.clearTimeout(startTimer);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [reducedMotion, step.id, targetPrompt]);

  const activeSources: SourceFilter[] = (() => {
    if (step.id === "select") {
      return phaseReady ? step.selectedSources : [];
    }
    if (step.id === "expand") {
      return phaseReady ? step.selectedSources : ["bofm"];
    }
    return step.selectedSources;
  })();

  const typedText = targetPrompt.slice(0, typedCount);
  const typingDone = typedCount >= targetPrompt.length;

  const badgeLabel =
    activeSources.length === 0
      ? "Choose a source"
      : activeSources.length === 1
        ? TUTORIAL_SOURCE_OPTIONS.find((item) => item.id === activeSources[0])
            ?.label ?? "Source-filtered"
        : `${activeSources.length} sources selected`;

  return (
    <div className="tutorial-anim-rise rounded-xl border border-study-border bg-study-sidebar p-4 text-study-ink sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-study-surface-tint-border bg-study-surface-tint px-2.5 py-1 text-[11px] font-medium text-study-ink">
          <Scale className="size-3" aria-hidden="true" />
          Grounded · {badgeLabel}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-study-border bg-study-surface px-2 py-0.5 text-[10px] font-semibold tracking-wider text-study-ink-muted uppercase">
          <Sparkles className="size-2.5" aria-hidden="true" />
          Demo preview
        </span>
      </div>

      {step.id === "welcome" && (
        <div className="grid gap-2.5 sm:grid-cols-3">
          {[
            { num: "1", title: "Select", desc: "Pick your sources" },
            { num: "2", title: "Ask", desc: "Focus your question" },
            { num: "3", title: "Verify", desc: "Read the citation" },
          ].map((item, idx) => (
            <div
              key={item.title}
              className="tutorial-anim-rise rounded-lg border border-study-border bg-study-surface p-3"
              style={{ animationDelay: `${idx * 90}ms` }}
            >
              <span className="mb-1.5 inline-flex size-5 items-center justify-center rounded-full bg-study-primary text-[11px] font-semibold text-white">
                {item.num}
              </span>
              <p className="text-xs font-semibold text-study-ink">{item.title}</p>
              <p className="mt-0.5 text-[11px] text-study-ink-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      )}

      {(step.id === "select" ||
        step.id === "ask" ||
        step.id === "expand" ||
        step.id === "try") && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {TUTORIAL_SOURCE_OPTIONS.map((option) => {
              const isActive = activeSources.includes(option.id);
              const justTapped =
                phaseReady &&
                ((step.id === "select" && option.id === "bofm") ||
                  (step.id === "expand" && option.id === "nt") ||
                  (step.id === "try" && option.id === "byu_speech"));
              return (
                <SourceChip
                  key={option.id}
                  label={option.label}
                  active={isActive}
                  justTapped={justTapped}
                />
              );
            })}
          </div>

          {step.prompt && (
            <div className="rounded-xl border border-study-input-border bg-study-surface p-3">
              <div className="flex items-end justify-between gap-3">
                <p className="min-h-10 flex-1 text-xs leading-5 text-study-ink sm:text-sm sm:leading-6">
                  {typedText}
                  {!typingDone && (
                    <span
                      aria-hidden="true"
                      className="tutorial-anim-caret ml-0.5 inline-block h-4 w-0.5 bg-study-primary align-middle"
                    />
                  )}
                </p>
                <span
                  aria-hidden="true"
                  className={`flex size-8 shrink-0 items-center justify-center rounded-lg bg-study-accent text-white transition-transform duration-300 ${
                    typingDone ? "tutorial-anim-tap" : "opacity-60"
                  }`}
                >
                  <ArrowUp className="size-4" />
                </span>
              </div>

              {step.pairedReferences && typingDone && (
                <div className="tutorial-anim-rise mt-2.5 flex flex-wrap gap-1.5 border-t border-study-border pt-2.5">
                  {step.pairedReferences.map((ref) => (
                    <span
                      key={ref}
                      className="inline-flex items-center gap-1 rounded-md border border-study-surface-tint-border bg-study-surface-tint px-2 py-0.5 text-[11px] font-medium text-study-ink"
                    >
                      <BookOpen className="size-3" aria-hidden="true" />
                      {ref}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {step.id === "verify" && step.demoAnswer && step.demoCitation && (
        <div className="space-y-3">
          <div className="rounded-xl border border-study-border bg-study-surface p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-study-ink">
              <BookOpen className="size-3.5" aria-hidden="true" />
              Sample grounded response
            </p>
            <p className="mt-1.5 text-xs leading-5 text-study-ink-body">
              {step.demoAnswer}
            </p>

            <button
              type="button"
              onClick={() => setCitationOpen((prev) => !prev)}
              aria-expanded={citationOpen}
              className={`mt-3 flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                citationOpen
                  ? "tutorial-anim-tap border-study-surface-tint-border bg-study-surface-tint"
                  : "border-study-border bg-study-bg hover:bg-study-surface-hover"
              }`}
            >
              <span>
                <span className="block text-[10px] font-semibold tracking-wider text-study-ink-muted uppercase">
                  {step.demoCitation.label}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-study-ink underline decoration-study-accent-decoration underline-offset-4">
                  {step.demoCitation.title}
                  <ExternalLink className="size-3" aria-hidden="true" />
                </span>
                <span className="ml-2 text-[11px] text-study-ink-muted">
                  {step.demoCitation.locator}
                </span>
              </span>
              <span className="text-[11px] font-medium text-study-ink-muted">
                {citationOpen ? "Hide excerpt" : "Open citation"}
              </span>
            </button>

            {citationOpen && (
              <div className="tutorial-anim-rise mt-2 rounded-lg border border-dashed border-study-surface-tint-border bg-study-bg p-3 text-xs leading-5 text-study-ink">
                <p className="mb-1 text-[10px] font-semibold tracking-wider text-study-ink-muted uppercase">
                  Source passage · {step.demoCitation.locator}
                </p>
                <p className="italic">{step.demoCitation.excerpt}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function TutorialModal({ open, onComplete, onSkip }: TutorialModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [replayTick, setReplayTick] = useState(0);
  const reducedMotion = usePrefersReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialogRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onSkip();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onSkip]);

  if (!open) return null;

  const step = TUTORIAL_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;
  const progressPercent = Math.round(
    ((stepIndex + 1) / TUTORIAL_STEPS.length) * 100,
  );

  function handleNext() {
    if (isLast) {
      onComplete();
      return;
    }
    setStepIndex((prev) => Math.min(prev + 1, TUTORIAL_STEPS.length - 1));
  }

  function handleBack() {
    setStepIndex((prev) => Math.max(prev - 1, 0));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onSkip();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-dialog-title"
        aria-describedby="tutorial-dialog-body"
        tabIndex={-1}
        className="w-full max-w-2xl rounded-2xl border border-study-border bg-study-bg p-5 text-study-ink shadow-2xl outline-none sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-study-primary text-white">
              <BookOpen className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-study-ink-muted uppercase">
                Step {stepIndex + 1} of {TUTORIAL_STEPS.length} · {step.title}
              </p>
              <h2
                id="tutorial-dialog-title"
                className="text-lg font-semibold leading-snug text-study-ink sm:text-xl"
              >
                {step.headline}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Skip tutorial"
            className="rounded-lg p-1.5 text-study-ink-muted transition-colors hover:bg-study-surface-hover hover:text-study-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div
          className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-study-sidebar"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-study-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <p
          id="tutorial-dialog-body"
          className="mt-4 text-sm leading-6 text-study-ink-muted"
        >
          {step.body}
        </p>

        <div className="mt-4">
          <TutorialStage
            key={`${step.id}-${replayTick}`}
            step={step}
            reducedMotion={reducedMotion}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-study-ink-muted">
            {step.takeaway}
          </p>
          {!isFirst && !reducedMotion && (
            <button
              type="button"
              onClick={() => setReplayTick((tick) => tick + 1)}
              className="inline-flex items-center gap-1 text-xs text-study-ink-muted underline underline-offset-4 hover:text-study-ink"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Replay animation
            </button>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-study-border pt-4">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Tutorial steps">
            {TUTORIAL_STEPS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={idx === stepIndex}
                aria-label={`Go to step ${idx + 1}: ${item.title}`}
                onClick={() => setStepIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === stepIndex
                    ? "w-5 bg-study-primary"
                    : "w-2 bg-study-border hover:bg-study-ring"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={onSkip}
              className="text-xs text-study-ink-muted hover:bg-study-surface-hover hover:text-study-ink sm:text-sm"
            >
              Skip
            </Button>
            {!isFirst && (
              <Button
                type="button"
                variant="outline"
                onClick={handleBack}
                className="gap-1.5 border-study-border bg-study-surface text-xs text-study-ink hover:bg-study-surface-hover sm:text-sm"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Back
              </Button>
            )}
            <Button
              type="button"
              onClick={handleNext}
              className="gap-1.5 bg-study-primary text-xs text-white hover:bg-study-primary-hover sm:text-sm"
            >
              {isFirst ? "Start tutorial" : isLast ? "Start studying" : "Next"}
              {!isLast && <ArrowRight className="size-3.5" aria-hidden="true" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
