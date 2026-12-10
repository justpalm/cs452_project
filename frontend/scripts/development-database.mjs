// AI-assisted: see AI-ATTRIBUTION.md
// Local development CLI transport only. Never import into an application route.
import { execFileSync } from "node:child_process";
import { mkdtemp, writeFile, rm, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const developmentProject = "ccvxbezixnmbphxnvhur";
export function loadDevelopmentConfiguration({ openai = false } = {}) {
  // Prefer the user's updated local-file key in this temporary CLI process.
  // Do not inspect, display or change any saved/system credential value.
  if (openai) delete process.env.OPENAI_API_KEY;
  process.loadEnvFile(new URL("../.env.local", import.meta.url));
  if (
    new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin !==
    `https://${developmentProject}.supabase.co`
  ) {
    throw new Error("Configured development project mismatch");
  }
}

export async function queryDevelopmentDatabase(sql) {
  const directory = await mkdtemp(join(tmpdir(), "gospel-search-"));
  const filename = join(directory, "query.sql");
  try {
    await writeFile(filename, sql, { mode: 0o600 });
    const options = {
      cwd: fileURLToPath(new URL("../../", import.meta.url)),
      encoding: "utf8",
      timeout: 90000,
      maxBuffer: 4_000_000,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    };
    let output;
    if (process.platform === "win32")
      output = execFileSync(
        "powershell.exe",
        [
          "-NoProfile",
          "-NonInteractive",
          "-Command",
          "& supabase db query --linked --project-ref ccvxbezixnmbphxnvhur --output json --file $env:GOSPEL_SEARCH_SQL; exit $LASTEXITCODE",
        ],
        { ...options, env: { ...process.env, GOSPEL_SEARCH_SQL: filename } },
      );
    else
      output = execFileSync(
        "supabase",
        [
          "db",
          "query",
          "--linked",
          "--project-ref",
          developmentProject,
          "--output",
          "json",
          "--file",
          filename,
        ],
        options,
      );
    const result = JSON.parse(output);
    if (!Array.isArray(result.rows)) throw new Error("Missing database rows");
    return result.rows;
  } catch {
    throw new Error(
      "Development database operation failed or outcome uncertain; no automatic retry",
    );
  } finally {
    await rm(filename, { force: true });
    await rmdir(directory);
  }
}

export const sampleSearchPreflight = `begin read only;
set local role service_role;
select (select count(*) from public.publications) as publications,
  (select count(*) from public.content_chunks) as chunks,
  (select count(*) from public.content_chunks where retired_at is null and embedding is not null) as active_vectors,
  has_function_privilege('service_role',
    to_regprocedure('public.search_sample_chunks(extensions.vector,integer,text[],integer,double precision)'), 'execute') is true as search_ready;
commit;`;
