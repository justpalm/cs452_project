// AI-assisted: see AI-ATTRIBUTION.md
import { checkDatabaseHealth } from "@/server/db/health";

export const dynamic = "force-dynamic";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };

  try {
    await checkDatabaseHealth();
    return Response.json(
      { status: "ok", database: "ok", pgvector: "ok" },
      { headers },
    );
  } catch {
    // Do not expose database errors, project configuration, or credentials.
    return Response.json(
      { status: "unavailable", message: "Database check failed. Check server configuration and migrations." },
      { status: 503, headers },
    );
  }
}
