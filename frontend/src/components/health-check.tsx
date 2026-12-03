"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export function HealthCheck() {
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState("Ready to check the server connection.");

  async function checkServer() {
    setChecking(true);
    setMessage("Checking the server...");

    try {
      const response = await fetch("/api/health", {
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error("Health request failed");

      const result: unknown = await response.json();
      if (
        !result ||
        typeof result !== "object" ||
        !("status" in result) ||
        result.status !== "ok"
      ) {
        throw new Error("Unexpected health response");
      }

      setMessage("Server connected. Database connectivity has not been checked.");
    } catch {
      setMessage("Unable to reach the server. Check that the application is running and try again.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="space-y-4">
      <Button onClick={checkServer} disabled={checking}>
        {checking ? "Checking..." : "Check server connection"}
      </Button>
      <p role="status" className="text-sm leading-6 text-muted-foreground">{message}</p>
    </div>
  );
}
