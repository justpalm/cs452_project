// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import Link from "next/link";
import { HealthCheck } from "@/components/health-check";
import { ThemeSwitcher } from "@/components/theme-switcher";

export default function StatusPage() {
  return (
    <main className="study-workspace mx-auto w-full max-w-xl space-y-6 px-6 py-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="text-sm text-study-accent underline decoration-study-accent-decoration underline-offset-4 hover:text-study-accent-hover">
          Back to study workspace
        </Link>
        <ThemeSwitcher />
      </div>
      <h1 className="text-3xl font-semibold">Application status</h1>
      <p className="text-sm leading-6 text-muted-foreground">This checks server connectivity to PostgreSQL and pgvector, not chat persistence or AI generation. Database configuration is required.</p>
      <HealthCheck />
      <a href="/api/health" className="inline-block text-sm text-study-accent underline decoration-study-accent-decoration underline-offset-4 hover:text-study-accent-hover">View server liveness</a>
    </main>
  );
}
