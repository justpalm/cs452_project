// AI-assisted: see AI-ATTRIBUTION.md
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

// Local development only: Next loads the user's local key, not a stale host key.
// Never inspect, print or change saved/system credentials.
const env = { ...process.env };
if (existsSync(new URL("../.env.local", import.meta.url))) delete env.OPENAI_API_KEY;
const child = spawn(process.execPath, [
  fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url)),
  "dev", "-p", "3001", ...process.argv.slice(2),
], { stdio: "inherit", env });
child.on("error", () => { console.error("Could not start the development server"); process.exitCode = 1; });
child.on("exit", (code) => { process.exitCode = code ?? 1; });
