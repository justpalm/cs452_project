// AI-assisted: see AI-ATTRIBUTION.md
"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export function HealthCheck() {
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState("Ready to check the database connection.");

  async function checkServer() {
    setChecking(true);
    setMessage("Checking the database and vector comparisons...");

    try {
      const response = await fetch("/api/health/database", {
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error("Health request failed");

      const result: unknown = await response.json();
      if (
        !result ||
        typeof result !== "object" ||
        !("status" in result) ||
        result.status !== "ok" ||
        !("database" in result) || result.database !== "ok" ||
        !("pgvector" in result) || result.pgvector !== "ok"
      ) {
        throw new Error("Unexpected health response");
      }

      setMessage("Database connected. Vector comparison checks passed.");
    } catch {
      setMessage("Database check failed. Check that the server is running, Supabase is configured, and migrations are applied.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="space-y-4">
      <Button onClick={checkServer} disabled={checking}>
        {checking ? "Checking..." : "Check database connection"}
      </Button>
      <p role="status" className="text-sm leading-6 text-muted-foreground">{message}</p>
    </div>
  );
}
