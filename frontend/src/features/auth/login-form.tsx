// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, CheckCircle2, Mail } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup";

export function LoginForm({ initialError }: { initialError?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState(initialError ?? "");
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError("");
    setInfoMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setInfoMessage("");

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = displayName.trim();

    if (!trimmedEmail) {
      setError("Enter your email address.");
      return;
    }
    if (mode === "signup" && (trimmedName.length < 1 || trimmedName.length > 100)) {
      setError("Username must be 1 to 100 characters.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const emailRedirectTo = `${window.location.origin}/auth/confirm`;

      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (signInError) {
          if (signInError.message.toLowerCase().includes("email not confirmed")) {
            setPendingVerificationEmail(trimmedEmail);
            setError("Verify your email before signing in. Check your inbox or resend the link below.");
          } else {
            setError(signInError.message);
          }
          return;
        }
        router.push("/");
        router.refresh();
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: { display_name: trimmedName },
          emailRedirectTo,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.push("/");
        router.refresh();
        return;
      }

      setPendingVerificationEmail(trimmedEmail);
      setPassword("");
      setInfoMessage(`Check ${trimmedEmail} for a verification link, then sign in.`);
    } catch {
      setError("Authentication request failed. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    const targetEmail = (pendingVerificationEmail || email).trim().toLowerCase();
    if (!targetEmail || resending) return;
    setResending(true);
    setError("");
    setInfoMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: targetEmail,
        options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
      });
      if (resendError) {
        setError(resendError.message);
      } else {
        setInfoMessage(`Verification email resent to ${targetEmail}.`);
      }
    } catch {
      setError("Could not resend the verification email.");
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="study-workspace flex min-h-svh flex-col items-center justify-center bg-[#fafbf9] px-5 py-12 text-[#243d36]">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-[#254e42] text-white">
            <BookOpen className="size-6" aria-hidden="true" />
          </span>
          <h1 className="font-serif text-3xl tracking-tight">Gospel Library AI</h1>
          <p className="mt-2 text-sm text-[#5c7066]">
            Sign in to study scriptures and BYU speeches with saved conversation history.
          </p>
        </div>

        <Card className="border-[#dce4d8] bg-white shadow-[0_4px_20px_#314e3410]">
          <CardContent className="space-y-5 pt-2">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#edf2ee] p-1" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signin"}
                onClick={() => switchMode("signin")}
                className={`rounded-lg py-2 text-sm font-medium transition-colors ${
                  mode === "signin" ? "bg-white text-[#243d36] shadow-sm" : "text-[#586d62] hover:text-[#243d36]"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                onClick={() => switchMode("signup")}
                className={`rounded-lg py-2 text-sm font-medium transition-colors ${
                  mode === "signup" ? "bg-white text-[#243d36] shadow-sm" : "text-[#586d62] hover:text-[#243d36]"
                }`}
              >
                Create account
              </button>
            </div>

            {error && (
              <div role="alert" className="rounded-lg border border-[#d9b8b8] bg-[#fdf3f3] px-3 py-2.5 text-xs leading-5 text-[#8a3b3b]">
                {error}
              </div>
            )}

            {infoMessage && (
              <div role="status" className="flex items-start gap-2 rounded-lg border border-[#b8cbb6] bg-[#eef3e9] px-3 py-2.5 text-xs leading-5 text-[#2d4f3c]">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{infoMessage}</span>
              </div>
            )}

            <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
              {mode === "signup" && (
                <div className="space-y-1.5">
                  <label htmlFor="display-name" className="block text-xs font-semibold text-[#354f42]">
                    Username
                  </label>
                  <input
                    id="display-name"
                    name="display_name"
                    type="text"
                    required
                    maxLength={100}
                    autoComplete="username"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    placeholder="How your name appears in the workspace"
                    className="h-10 w-full rounded-lg border border-[#cad7c7] bg-white px-3 text-sm outline-none focus:border-[#315b43] focus:ring-2 focus:ring-[#91ab83]/50"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-xs font-semibold text-[#354f42]">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="h-10 w-full rounded-lg border border-[#cad7c7] bg-white px-3 text-sm outline-none focus:border-[#315b43] focus:ring-2 focus:ring-[#91ab83]/50"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-xs font-semibold text-[#354f42]">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={mode === "signup" ? "At least 6 characters" : "Enter your password"}
                  className="h-10 w-full rounded-lg border border-[#cad7c7] bg-white px-3 text-sm outline-none focus:border-[#315b43] focus:ring-2 focus:ring-[#91ab83]/50"
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="h-10 w-full bg-[#315b43] text-white hover:bg-[#264a35]"
              >
                {submitting
                  ? mode === "signin"
                    ? "Signing in..."
                    : "Creating account..."
                  : mode === "signin"
                    ? "Sign in"
                    : "Create account"}
              </Button>
            </form>

            {pendingVerificationEmail && (
              <div className="border-t border-[#e4e9e3] pt-3">
                <button
                  type="button"
                  onClick={() => void handleResend()}
                  disabled={resending}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#315b43] underline underline-offset-4 hover:text-[#244a35] disabled:opacity-50"
                >
                  <Mail className="size-3.5" aria-hidden="true" />
                  {resending ? "Resending..." : "Resend verification email"}
                </button>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-[#647167]">
          <Link href="/status" className="underline underline-offset-4 hover:text-[#243d36]">
            Application status
          </Link>
        </p>
      </div>
    </main>
  );
}
