import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONTENT_DIR = path.join(ROOT, "src", "content");
const PUBLIC_DIR = path.join(ROOT, "public");
const LOCAL_REPO = path.resolve(ROOT, "..", "markdown-flow");
const REPO_SLUG = "nicholas-owen/markdown-flow";
const RAW_BASE = `https://raw.githubusercontent.com/${REPO_SLUG}/main`;
const RELEASE_API =
  process.env.RELEASE_API_URL ||
  `https://api.github.com/repos/${REPO_SLUG}/releases/latest`;
const FALLBACK_RELEASE_URL = `https://github.com/${REPO_SLUG}/releases/latest`;

const SOURCES = [
  {
    name: "FEATURES.md",
    remote: process.env.FEATURES_URL || `${RAW_BASE}/FEATURES.md`,
    out: "features.md",
    transform: (text) => text,
  },
  {
    name: "GITHUB-GUIDE.md",
    remote: process.env.GITHUB_GUIDE_URL || `${RAW_BASE}/GITHUB-GUIDE.md`,
    out: "github-guide.md",
    transform: (text) => text,
    syncImages: true,
  },
  {
    name: "DIAGRAMS.md",
    remote: process.env.DIAGRAMS_URL || `${RAW_BASE}/DIAGRAMS.md`,
    out: "diagrams.md",
    transform: (text) => text,
    syncImages: true,
    recordDimensionsOut: "diagram-dimensions.json",
    cssScale: 1.5, // PNGs are rendered at 1.5x (1140px -> 760 CSS px)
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

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  const mb = bytes / (1024 * 1024);
  return mb >= 10 ? `${mb.toFixed(0)} MB` : `${mb.toFixed(1)} MB`;
}

function readPngDimensions(buf) {
  // PNG magic: 89 50 4E 47 0D 0A 1A 0A; IHDR width at bytes 16..19, height at 20..23
  if (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  }
  return null;
}

function classifyReleaseAssets(release) {
  const assets = Array.isArray(release.assets) ? release.assets : [];
  const pick = (predicate) => {
    const a = assets.find((item) => predicate(item.name || ""));
    if (!a) return null;
    return {
      name: a.name,
      url: a.browser_download_url,
      size: formatBytes(a.size),
    };
  };

  const isArm = (n) => /(aarch64|arm64)/i.test(n);
  const isX64 = (n) => /(amd64|x86_64|x64)/i.test(n);

  return {
    tag: release.tag_name || "",
    releaseUrl: release.html_url || FALLBACK_RELEASE_URL,
    windows: {
      msi: pick((n) => n.endsWith(".msi") && !n.endsWith(".sig")),
      exe: pick((n) => n.endsWith("-setup.exe") && !n.endsWith(".sig")),
    },
    macos: {
      dmg: pick((n) => n.endsWith(".dmg") && !n.endsWith(".sig")),
    },
    linux: {
      appImageX64: pick((n) => n.endsWith(".AppImage") && !isArm(n)),
      debX64: pick((n) => n.endsWith(".deb") && (isX64(n) || !isArm(n))),
      rpmX64: pick((n) => n.endsWith(".rpm") && (isX64(n) || !isArm(n))),
      appImageArm: pick((n) => n.endsWith(".AppImage") && isArm(n)),
      debArm: pick((n) => n.endsWith(".deb") && isArm(n)),
      rpmArm: pick((n) => n.endsWith(".rpm") && isArm(n)),
    },
  };
}

async function syncReleaseAssets() {
  const outPath = path.join(CONTENT_DIR, "release-assets.json");
  try {
    const headers = {
      Accept: "application/vnd.github+json",
      "User-Agent": "markdown-flow-website-sync",
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }
    const res = await fetch(RELEASE_API, { headers });
    if (!res.ok) {
      throw new Error(`${res.status} ${res.statusText}`);
    }
    const release = await res.json();
    const manifest = classifyReleaseAssets(release);
    const json = `${JSON.stringify(manifest, null, 2)}\n`;
    await writeFile(outPath, json, "utf8");
    console.log(
      `Synced release assets (${manifest.tag || "latest"}) -> src/content/release-assets.json (${json.length} bytes)`
    );
  } catch (err) {
    if (existsSync(outPath)) {
      console.warn(
        `Keeping existing src/content/release-assets.json (could not fetch ${RELEASE_API}: ${err.message})`
      );
    } else {
      const fallback = {
        tag: "",
        releaseUrl: FALLBACK_RELEASE_URL,
        windows: { msi: null, exe: null },
        macos: { dmg: null },
        linux: {
          appImageX64: null,
          debX64: null,
          rpmX64: null,
          appImageArm: null,
          debArm: null,
          rpmArm: null,
        },
      };
      await writeFile(outPath, `${JSON.stringify(fallback, null, 2)}\n`, "utf8");
      console.warn(
        `Wrote fallback src/content/release-assets.json (could not fetch ${RELEASE_API}: ${err.message})`
      );
    }
  }
}

function toDarkVariant(relPath) {
  const dot = relPath.lastIndexOf(".");
  if (dot <= 0) return null;
  const stem = relPath.slice(0, dot);
  if (stem.endsWith("_dark")) return null;
  return `${stem}_dark${relPath.slice(dot)}`;
}

async function copyOrFetchFile(rel, preferRemote, kindLabel = "image") {
  const localFile = path.join(LOCAL_REPO, rel);
  const destFile = path.join(PUBLIC_DIR, rel);
  await mkdir(path.dirname(destFile), { recursive: true });

  if (!preferRemote && existsSync(LOCAL_REPO)) {
    if (!existsSync(localFile)) {
      throw new Error(`Missing local ${kindLabel}: ../markdown-flow/${rel}`);
    }
    const buf = await readFile(localFile);
    await writeFile(destFile, buf);
    return buf;
  }

  const url = `${RAW_BASE}/${rel}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Missing remote ${kindLabel}: ${url} (${res.status} ${res.statusText})`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(destFile, buf);
  return buf;
}

/**
 * Finds all relative image paths referenced in a synced Markdown file
 * and copies/fetches both the light image and its matching *_dark twin into public/.
 * Fails with a clear error if either the light image or its _dark twin is missing.
 */
async function syncReferencedImages(markdown, preferRemote, recordDimensionsOut, cssScale = 1) {
  const matches = [...markdown.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)];
  const relPaths = [
    ...new Set(
      matches
        .map((m) => m[1])
        .filter((p) => !/^https?:\/\//i.test(p) && !p.startsWith("data:") && !p.includes(".."))
    ),
  ];

  const folders = new Set();
  const dimensions = {};
  let syncedLight = 0;
  let syncedDark = 0;

  for (const rel of relPaths) {
    folders.add(path.posix.dirname(rel));
    const lightBuf = await copyOrFetchFile(rel, preferRemote, "light image");
    syncedLight++;

    if (recordDimensionsOut) {
      const dims = readPngDimensions(lightBuf);
      if (dims) {
        dimensions[rel] = {
          width: Math.round(dims.width / cssScale),
          height: Math.round(dims.height / cssScale),
        };
      }
    }

    const darkRel = toDarkVariant(rel);
    if (darkRel) {
      await copyOrFetchFile(darkRel, preferRemote, "_dark twin image");
      syncedDark++;
    }
  }

  const folderLabel =
    folders.size > 0
      ? [...folders].map((f) => `public/${f}/`).join(", ")
      : "public/";

  console.log(
    `Synced ${syncedLight}/${relPaths.length} light and ${syncedDark}/${relPaths.length} _dark guide images -> ${folderLabel}`
  );

  if (recordDimensionsOut) {
    const dimJson = `${JSON.stringify(dimensions, null, 2)}\n`;
    await writeFile(path.join(CONTENT_DIR, recordDimensionsOut), dimJson, "utf8");
    console.log(
      `Recorded ${Object.keys(dimensions).length} image dimensions -> src/content/${recordDimensionsOut}`
    );
  }
}

/**
 * Syncs FEATURES.md, GITHUB-GUIDE.md, DIAGRAMS.md (plus all light/_dark images),
 * app version, and latest GitHub release assets (read-only).
 */
async function syncOne(
  { name, remote, out, transform, syncImages, recordDimensionsOut, cssScale },
  preferRemote
) {
  const local = path.join(LOCAL_REPO, name);
  const outPath = path.join(CONTENT_DIR, out);
  let text = "";
  let sourceLabel = "";

  if (!preferRemote && existsSync(local)) {
    text = await readFile(local, "utf8");
    sourceLabel = `local ../markdown-flow/${name} (read-only)`;
  } else {
    const res = await fetch(remote);
    if (!res.ok) {
      if (existsSync(outPath)) {
        console.warn(`Keeping existing src/content/${out} (failed to fetch ${remote}: ${res.status})`);
        return;
      }
      throw new Error(`Failed to fetch ${remote}: ${res.status} ${res.statusText}`);
    }
    text = await res.text();
    sourceLabel = remote;
  }

  const output = transform(text);
  await writeFile(outPath, output, "utf8");
  console.log(`Synced ${name} from ${sourceLabel} -> src/content/${out} (${output.length} bytes)`);

  if (syncImages) {
    await syncReferencedImages(text, preferRemote, recordDimensionsOut, cssScale);
  }
}

async function sync() {
  const preferRemote = process.argv.includes("--remote") || Boolean(process.env.CI);
  await mkdir(CONTENT_DIR, { recursive: true });
  for (const source of SOURCES) {
    await syncOne(source, preferRemote);
  }
  await syncReleaseAssets();
}

sync().catch((err) => {
  console.error("sync-docs failed:", err.message);
  process.exitCode = 1;
});
