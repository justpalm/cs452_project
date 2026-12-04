// AI-assisted: see AI-ATTRIBUTION.md
import { BookOpen, CheckCircle2, ArrowUpRight } from "lucide-react";

import { HealthCheck } from "@/components/health-check";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-svh max-w-5xl flex-col justify-center px-6 py-16 sm:px-10">
      <div className="mb-12 flex items-center gap-3 text-sm font-medium tracking-wide">
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <BookOpen className="size-5" aria-hidden="true" />
        </span>
        Gospel Library AI
      </div>

      <div className="max-w-2xl">
        <p className="mb-4 text-sm font-medium text-muted-foreground">MILESTONE 1 / PROJECT FOUNDATION</p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">A foundation for thoughtful study.</h1>
        <p className="mt-6 text-lg leading-8 text-muted-foreground">
          A workspace for exploring questions through source-grounded summaries
          and verifiable references. The application foundation is ready;
          search and AI answers are coming in later milestones.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="size-5" aria-hidden="true" /> Application status
            </CardTitle>
            <CardDescription>Check the server connection to PostgreSQL and pgvector.</CardDescription>
          </CardHeader>
          <CardContent><HealthCheck /></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>One question. Sources you can follow.</CardTitle>
            <CardDescription>Our first complete workflow is Balanced mode.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-6 text-muted-foreground">
            <p>Start with a small collection, find relevant passages, and return a summary with clickable citations.</p>
            <p>Database connectivity can be checked here. Search and AI answers are coming in later milestones.</p>
          </CardContent>
        </Card>
      </div>
      <a href="/api/health" className="mt-8 inline-flex w-fit items-center gap-1 text-sm underline underline-offset-4">
        View server health response <ArrowUpRight className="size-4" aria-hidden="true" />
      </a>
    </main>
  );
}
