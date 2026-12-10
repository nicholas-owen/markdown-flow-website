import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_FILE = path.join(ROOT, "src", "content", "features.md");
const LOCAL_SOURCE = path.resolve(ROOT, "..", "markdown-flow", "FEATURES.md");
const REMOTE_URL =
  process.env.FEATURES_URL ||
  "https://raw.githubusercontent.com/nicholas-owen/markdown-flow/main/FEATURES.md";

/**
 * Syncs FEATURES.md from the canonical markdown-flow repository (read-only).
 * Order of preference:
 *   1. --remote flag or CI environment -> fetch from GitHub raw URL
 *   2. Local sibling repo ../markdown-flow/FEATURES.md (read-only)
 *   3. Fallback to remote GitHub raw URL
 */
async function sync() {
  const preferRemote =
    process.argv.includes("--remote") || Boolean(process.env.CI);

  let markdown = "";
  let sourceLabel = "";

  if (!preferRemote && existsSync(LOCAL_SOURCE)) {
    markdown = await readFile(LOCAL_SOURCE, "utf8");
    sourceLabel = "local ../markdown-flow/FEATURES.md (read-only)";
  } else {
    const res = await fetch(REMOTE_URL);
    if (!res.ok) {
      throw new Error(`Failed to fetch ${REMOTE_URL}: ${res.status} ${res.statusText}`);
    }
    markdown = await res.text();
    sourceLabel = REMOTE_URL;
  }

  await mkdir(path.dirname(OUT_FILE), { recursive: true });
  await writeFile(OUT_FILE, markdown, "utf8");
  console.log(`Synced FEATURES.md from ${sourceLabel} -> src/content/features.md (${markdown.length} bytes)`);
}

sync().catch((err) => {
  console.error("sync-docs failed:", err.message);
  process.exitCode = 1;
});
