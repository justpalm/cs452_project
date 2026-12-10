// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
export const THEME_IDS = ["green", "blue", "teal", "indigo", "amber", "plum"] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export type ThemeOption = {
  id: ThemeId;
  label: string;
  swatch: string;
};

export const DEFAULT_THEME: ThemeId = "green";
export const THEME_STORAGE_KEY = "gospel-library-theme";

export const THEMES: readonly ThemeOption[] = [
  { id: "green", label: "Forest (Default)", swatch: "#254e42" },
  { id: "blue", label: "Sapphire", swatch: "#234b7a" },
  { id: "teal", label: "Ocean", swatch: "#1f5e6b" },
  { id: "indigo", label: "Midnight", swatch: "#384285" },
  { id: "amber", label: "Parchment", swatch: "#734b24" },
  { id: "plum", label: "Garnet", swatch: "#6c314c" },
] as const;

export function isValidTheme(value: unknown): value is ThemeId {
  return typeof value === "string" && (THEME_IDS as readonly string[]).includes(value);
}

export function resolveTheme(value: unknown): ThemeId {
  return isValidTheme(value) ? value : DEFAULT_THEME;
}

export function readStoredTheme(): ThemeId {
  if (typeof window === "undefined") return DEFAULT_THEME;
  try {
    return resolveTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME;
  }
}

export function applyTheme(theme: ThemeId): void {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = theme;
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures in restricted browsing contexts.
    }
  }
}

export function getThemeInitScript(): string {
  const validList = JSON.stringify(THEME_IDS);
  return `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(${validList}.indexOf(t)!==-1){document.documentElement.dataset.theme=t;}}catch(e){}})();`;
}
