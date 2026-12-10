// AI-assisted: see AI-ATTRIBUTION.md
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

// Local development prefers the local-file key over a stale inherited key.
// This changes only this process and its child, never saved/system settings.
const inheritedKey = process.env.OPENAI_API_KEY;
delete process.env.OPENAI_API_KEY;
try {
  process.loadEnvFile(new URL("../.env.local", import.meta.url));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
if (process.env.OPENAI_API_KEY === undefined && inheritedKey !== undefined) {
  process.env.OPENAI_API_KEY = inheritedKey;
}
const next = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const child = spawn(process.execPath, [next, "dev", "-p", "3001", ...process.argv.slice(2)], {
  stdio: "inherit", windowsHide: true,
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("error", () => { console.error("Could not start the local development server."); process.exitCode = 1; });
child.on("exit", (code) => { process.exitCode = code ?? 1; });
