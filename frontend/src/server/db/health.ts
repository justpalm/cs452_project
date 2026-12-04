// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";

import { createDatabaseClient } from "@/server/db/client";

/** Verify SQL execution and known vector distances using the anonymous role. */
export async function checkDatabaseHealth() {
  const { data, error } = await createDatabaseClient()
    .rpc("database_health")
    .abortSignal(AbortSignal.timeout(5_000));

  if (error) throw new Error("Database readiness query failed", { cause: error });

  const expected: Record<string, number> = {
    identical_cosine_distance: 0,
    orthogonal_cosine_distance: 1,
    opposite_cosine_distance: 2,
    euclidean_distance: 5,
  };
  const result: unknown = data;

  if (!result || typeof result !== "object") {
    throw new Error("Unexpected database readiness response");
  }

  for (const [name, expectedValue] of Object.entries(expected)) {
    const value: unknown = (result as Record<string, unknown>)[name];
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      Math.abs(value - expectedValue) > 0.000001
    ) {
      throw new Error("Unexpected vector distance result");
    }
  }
}
