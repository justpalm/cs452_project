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
        className={`absolute top-0 right-0 z-20 flex h-9 items-center rounded-full border border-study-border bg-study-surface p-[3px] transition-shadow duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          open ? "shadow-sm" : "shadow-xs"
        }`}
      >
        <div
          id={groupId}
          role="radiogroup"
          aria-label="Color theme"
          aria-hidden={!open}
          className={`overflow-hidden transition-[width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            open ? "w-[164px] opacity-100" : "pointer-events-none w-0 opacity-0"
          }`}
        >
          <div className="flex w-[164px] items-center gap-1.5 py-1 pr-2 pl-1.5">
              {THEMES.map((option, index) => {
                const isSelected = activeTheme === option.id;
                const delayMs = open ? (THEMES.length - 1 - index) * 28 : index * 16;
                return (
                  <span
                    key={option.id}
                    style={{ transitionDelay: `${delayMs}ms` }}
                    className={`inline-flex shrink-0 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none ${
                      open ? "translate-x-0 scale-100 opacity-100" : "translate-x-3 scale-50 opacity-0"
                    }`}
                  >
                    <button
                      type="button"
                      role="radio"
                      tabIndex={open ? 0 : -1}
                      aria-checked={isSelected}
                      aria-label={`Use ${option.label} theme`}
                      title={option.label}
                      onClick={() => selectTheme(option.id)}
                      style={{ backgroundColor: option.swatch }}
                      className={`flex size-5 items-center justify-center rounded-full transition-[transform,opacity] duration-150 hover:scale-110 motion-reduce:transition-none ${
                        isSelected
                          ? "opacity-100 ring-2 ring-study-ink/70 ring-offset-2 ring-offset-study-surface"
                          : "opacity-85 hover:opacity-100"
                      }`}
                    >
                      {isSelected && (
                        <Check
                          className={`size-3 text-white transition-transform duration-200 motion-reduce:transition-none ${
                            open ? "scale-100" : "scale-0"
                          }`}
                          strokeWidth={3}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </span>
                );
              })}
          </div>
        </div>
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls={groupId}
          aria-label={open ? "Collapse color themes" : "Choose color theme"}
          title={open ? "Hide themes" : "Color theme"}
          onClick={() => setOpen((current) => !current)}
          className={`flex size-7 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${
            open
              ? "bg-study-surface-tint text-study-accent"
              : "text-study-ink-muted hover:bg-study-surface-hover hover:text-study-ink"
          }`}
        >
          <Palette
            className={`size-4 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none ${
              open ? "-rotate-12 scale-95" : "rotate-0 scale-100"
            }`}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
}
