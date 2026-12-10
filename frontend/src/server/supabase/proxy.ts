// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isPublicHealthApiPath, isPublicPagePath } from "@/lib/auth-paths";

function redirectWithCookies(url: URL, source: NextResponse): NextResponse {
  const redirectResponse = NextResponse.redirect(url);
  for (const cookie of source.cookies.getAll()) {
    redirectResponse.cookies.set(cookie);
  }
  return redirectResponse;
}

export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  if (isPublicHealthApiPath(pathname)) {
    return NextResponse.next({ request });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Supabase auth configuration is missing." },
        { status: 503 },
      );
    }
    if (isPublicPagePath(pathname)) {
      return NextResponse.next({ request });
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        supabaseResponse = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          supabaseResponse.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (!isPublicPagePath(pathname)) {
      const loginUrl = new URL("/login", request.url);
      return redirectWithCookies(loginUrl, supabaseResponse);
    }
    return supabaseResponse;
  }

  if (pathname === "/login") {
    return redirectWithCookies(new URL("/", request.url), supabaseResponse);
  }

  return supabaseResponse;
}
