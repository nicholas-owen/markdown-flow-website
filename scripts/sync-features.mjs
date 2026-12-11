import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONTENT_DIR = path.join(ROOT, "src", "content");
const LOCAL_REPO = path.resolve(ROOT, "..", "markdown-flow");
const RAW_BASE = "https://raw.githubusercontent.com/nicholas-owen/markdown-flow/main";

const SOURCES = [
  {
    name: "FEATURES.md",
    remote: process.env.FEATURES_URL || `${RAW_BASE}/FEATURES.md`,
    out: "features.md",
    transform: (text) => text,
  },
  {
    name: "package.json",
    remote: process.env.APP_PACKAGE_URL || `${RAW_BASE}/package.json`,
    out: "app-version.json",
    transform: (text) => {
      const { version } = JSON.parse(text);
      if (typeof version !== "string" || !/^\d+\.\d+\.\d+/.test(version)) {
        throw new Error(`package.json has no usable version: ${version}`);
      }
      return `${JSON.stringify({ version }, null, 2)}\n`;
    },
  },
];

/**
 * Syncs FEATURES.md and the app version from the canonical markdown-flow repository (read-only).
 * Order of preference:
 *   1. --remote flag or CI environment -> fetch from GitHub raw URLs
 *   2. Local sibling repo ../markdown-flow (read-only)
 *   3. Fallback to the remote GitHub raw URLs
 */
async function syncOne({ name, remote, out, transform }, preferRemote) {
  const local = path.join(LOCAL_REPO, name);
  let text = "";
  let sourceLabel = "";

  if (!preferRemote && existsSync(local)) {
    text = await readFile(local, "utf8");
    sourceLabel = `local ../markdown-flow/${name} (read-only)`;
  } else {
    const res = await fetch(remote);
    if (!res.ok) {
      throw new Error(`Failed to fetch ${remote}: ${res.status} ${res.statusText}`);
    }
    text = await res.text();
    sourceLabel = remote;
  }

  const output = transform(text);
  await writeFile(path.join(CONTENT_DIR, out), output, "utf8");
  console.log(`Synced ${name} from ${sourceLabel} -> src/content/${out} (${output.length} bytes)`);
}

async function sync() {
  const preferRemote = process.argv.includes("--remote") || Boolean(process.env.CI);
  await mkdir(CONTENT_DIR, { recursive: true });
  for (const source of SOURCES) {
    await syncOne(source, preferRemote);
  }
}

sync().catch((err) => {
  console.error("sync-docs failed:", err.message);
  process.exitCode = 1;
});
