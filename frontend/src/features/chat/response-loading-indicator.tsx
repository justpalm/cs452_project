// AI-assisted: see AI-ATTRIBUTION.md
"use client";

interface ResponseLoadingIndicatorProps {
  text?: string;
}

export function ResponseLoadingIndicator({
  text = "Searching and preparing a response...",
}: ResponseLoadingIndicatorProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-3 inline-flex items-center gap-3 text-sm leading-6"
    >
      <span className="sr-only">{text}</span>

      <span
        aria-hidden="true"
        className="study-book-loader relative inline-flex h-5 w-7 shrink-0 items-center justify-center text-study-accent"
      >
        <svg
          viewBox="0 0 28 20"
          fill="none"
          className="h-5 w-7 overflow-visible"
        >
          {/* Open book outer covers and spine */}
          <path
            d="M2 4.5C2 3.67 2.67 3 3.5 3H11.5C12.88 3 14 4.12 14 5.5V17.5C13.2 16.55 12 16 10.7 16H3.5C2.67 16 2 15.33 2 14.5V4.5Z"
            fill="var(--study-surface)"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M26 4.5C26 3.67 25.33 3 24.5 3H16.5C15.12 3 14 4.12 14 5.5V17.5C14.8 16.55 16 16 17.3 16H24.5C25.33 16 26 15.33 26 14.5V4.5Z"
            fill="var(--study-surface)"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Subtle static page lines */}
          <path
            d="M5 7H10.5M5 10H10M17.5 7H23M18 10H23"
            stroke="var(--study-accent-decoration)"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </svg>

        {/* Flipping page leaves anchored at the spine */}
        <span className="study-book-page study-book-page-1 pointer-events-none absolute top-[3px] left-1/2 h-[13px] w-[11px] rounded-r-[2px] border border-study-accent bg-study-surface shadow-2xs" />
        <span className="study-book-page study-book-page-2 pointer-events-none absolute top-[3px] left-1/2 h-[13px] w-[11px] rounded-r-[2px] border border-study-accent/85 bg-study-surface-tint shadow-2xs" />
        <span className="study-book-page study-book-page-3 pointer-events-none absolute top-[3px] left-1/2 h-[13px] w-[11px] rounded-r-[2px] border border-study-accent/70 bg-study-surface shadow-2xs" />
      </span>

      <span aria-hidden="true" className="study-loading-sheen font-medium">
        {text}
      </span>
    </div>
  );
}
