// AI-assisted: see AI-ATTRIBUTION.md
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const script = fileURLToPath(new URL("fetch-book-of-mormon.py", import.meta.url));
const outFolder = new URL("../../data/samples/book-of-mormon/", import.meta.url);

async function main() {
  await mkdir(outFolder, { recursive: true });
  const child = spawn("python", ["-B", script], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env },
  });
  const code = await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (status) => resolve(status ?? 1));
  });
  if (code !== 0) throw new Error(`Book of Mormon preparation exited ${code}`);
  const output = new URL("verses.json", outFolder);
  const bytes = await (await import("node:fs/promises")).readFile(output);
  console.log(JSON.stringify({
    sha256: createHash("sha256").update(bytes).digest("hex"),
    output: fileURLToPath(output),
  }));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Book of Mormon preparation failed");
  process.exitCode = 1;
});
