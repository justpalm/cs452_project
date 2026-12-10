// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/login-form";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/");
  }

  const params = await searchParams;
  const initialError =
    params.error === "verification_failed"
      ? "Email verification link is invalid or expired. Sign in or request a new link."
      : undefined;

  return <LoginForm initialError={initialError} />;
}
