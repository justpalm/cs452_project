// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Check, Palette } from "lucide-react";
import {
  applyTheme,
  DEFAULT_THEME,
  readStoredTheme,
  resolveTheme,
  THEME_STORAGE_KEY,
  THEMES,
  type ThemeId,
} from "@/lib/theme";

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) {
      applyTheme(readStoredTheme());
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): ThemeId {
  if (typeof document !== "undefined" && document.documentElement.dataset.theme) {
    return resolveTheme(document.documentElement.dataset.theme);
  }
  return readStoredTheme();
}

function getServerSnapshot(): ThemeId {
  return DEFAULT_THEME;
}

export function ThemeSwitcher({ className = "" }: { className?: string }) {
  const activeTheme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const groupId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function selectTheme(theme: ThemeId) {
    applyTheme(theme);
    for (const listener of listeners) {
      listener();
    }
  }

  return (
    <div ref={containerRef} className={`relative inline-block size-9 shrink-0 ${className}`}>
      <div
        className={`absolute top-0 right-0 z-20 flex h-9 items-center rounded-full border border-study-border bg-study-surface shadow-xs ${
          open ? "gap-1.5 py-[3px] pr-[3px] pl-2.5" : "p-[3px]"
        }`}
      >
        {open && (
          <div id={groupId} role="radiogroup" aria-label="Color theme" className="flex items-center gap-1.5 pr-1">
            {THEMES.map((option) => {
              const isSelected = activeTheme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`Use ${option.label} theme`}
                  title={option.label}
                  onClick={() => selectTheme(option.id)}
                  style={{ backgroundColor: option.swatch }}
                  className={`flex size-5 items-center justify-center rounded-full transition-transform hover:scale-110 ${
                    isSelected
                      ? "ring-2 ring-study-ink/70 ring-offset-2 ring-offset-study-surface"
                      : "opacity-85 hover:opacity-100"
                  }`}
                >
                  {isSelected && <Check className="size-3 text-white" strokeWidth={3} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls={open ? groupId : undefined}
          aria-label={open ? "Collapse color themes" : "Choose color theme"}
          title={open ? "Hide themes" : "Color theme"}
          onClick={() => setOpen((current) => !current)}
          className={`flex size-7 shrink-0 items-center justify-center rounded-full transition-colors ${
            open
              ? "bg-study-surface-tint text-study-accent"
              : "text-study-ink-muted hover:bg-study-surface-hover hover:text-study-ink"
          }`}
        >
          <Palette className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
