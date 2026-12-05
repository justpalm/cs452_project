// AI-assisted: see AI-ATTRIBUTION.md
import Link from "next/link";
import { HealthCheck } from "@/components/health-check";

export default function StatusPage() {
  return (
    <main className="mx-auto w-full max-w-xl space-y-6 px-6 py-16">
      <Link href="/" className="text-sm underline underline-offset-4">Back to study workspace</Link>
      <h1 className="text-3xl font-semibold">Application status</h1>
      <p className="text-sm leading-6 text-muted-foreground">This checks server connectivity to PostgreSQL and pgvector, not chat persistence or AI generation. Database configuration is required.</p>
      <HealthCheck />
      <a href="/api/health" className="inline-block text-sm underline underline-offset-4">View server liveness</a>
    </main>
  );
}
