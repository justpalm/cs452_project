// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
export function isPublicHealthApiPath(pathname: string): boolean {
  return pathname === "/api/health" || pathname.startsWith("/api/health/");
}

export function isPublicPagePath(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname === "/auth/confirm" ||
    pathname === "/status"
  );
}

export function sanitizeNextPath(next: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return "/";
  }
  return next;
}
