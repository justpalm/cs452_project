// AI-assisted: see AI-ATTRIBUTION.md
// CLI-only transport. Never import into application routes or browser code.
import { readFile } from "node:fs/promises";
import { Client } from "pg";
import { sampleProject } from "./sample-database.mjs";

export function importConnectionOptions(connectionString, ca) {
  try {
    const url = new URL(connectionString);
    const direct = url.hostname === `db.${sampleProject}.supabase.co` && decodeURIComponent(url.username) === "postgres";
    const session = /^[a-z0-9-]+[.]pooler[.]supabase[.]com$/.test(url.hostname) &&
      decodeURIComponent(url.username) === `postgres.${sampleProject}`;
    if (!["postgres:", "postgresql:"].includes(url.protocol) || !(direct || session) ||
        !url.password || url.pathname !== "/postgres" || (url.port && url.port !== "5432") ||
        url.search || url.hash) throw new Error();
    return { connectionString, ssl: { rejectUnauthorized: true, ...(ca ? { ca } : {}) },
      connectionTimeoutMillis: 15000, query_timeout: 90000, statement_timeout: 60000,
      application_name: "gospel-scripture-import" };
  } catch {
    throw new Error("Configure IMPORT_DATABASE_URL for the pinned project's direct/session PostgreSQL endpoint (port 5432, no URL options)");
  }
}

/** One session for the entire job; close on any query failure, never replay it. */
export async function withDatabaseClient(options, run, ClientType = Client) {
  const client = new ClientType(options);
  let failed = false;
  client.on("error", () => { failed = true; });
  try {
    await client.connect();
  } catch {
    await client.end().catch(() => {});
    throw new Error("Import database connection failed; check local connection/TLS configuration");
  }
  const query = async (sql) => {
    if (failed) throw new Error("Import database session is unavailable; no automatic retry");
    try {
      // Multi-statement transactions return multiple results; COMMIT has no rows.
      const results = await client.query(sql);
      return (Array.isArray(results) ? results : [results]).flatMap(result => result.rows ?? []);
    } catch {
      failed = true;
      throw new Error("Import database operation failed or outcome uncertain; reconcile before resuming; no automatic retry");
    }
  };
  let completed = false;
  try {
    const result = await run(query);
    if (failed) throw new Error("Import database session failed; reconcile before resuming");
    completed = true;
    return result;
  } finally {
    // Closing an aborted session rolls back its uncommitted transaction.
    try { await client.end(); }
    catch { if (completed) throw new Error("Import database close failed; reconcile before resuming"); }
  }
}

export async function withImportDatabase(run) {
  // Validate destination before reading an optional certificate file.
  const options = importConnectionOptions(process.env.IMPORT_DATABASE_URL);
  if (process.env.IMPORT_DATABASE_CA_FILE) {
    try { options.ssl.ca = await readFile(process.env.IMPORT_DATABASE_CA_FILE, "utf8"); }
    catch { throw new Error("Cannot read IMPORT_DATABASE_CA_FILE"); }
  }
  return withDatabaseClient(options, run);
}
