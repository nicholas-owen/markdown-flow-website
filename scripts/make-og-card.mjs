// Renders the 1200x630 link-preview card (public/og-card.png) that index.html names in og:image.
//
// The card is an HTML page with the site's own fonts inlined, screenshotted by a headless
// Chromium browser (Edge or Chrome). Run it after `npm install`, whenever the wording,
// colours or logo change:
//
//   npm run og-card
//
// Set CHROME_PATH to use a browser that isn't found on its own.
// Pass --keep-html to keep the generated page (in your temp folder) for tweaking in a browser.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public");
const pngPath = path.join(outDir, "og-card.png");
const keepHtml = process.argv.includes("--keep-html");

// ---- Wording ---------------------------------------------------------------------------
// Keep these in step with the hero section in src/App.tsx.

const HEADLINE = "Ordinary <code>.md</code> files.<br><em>Flowing</em> into form.";
const LEAD = "A local-first visual Markdown editor for Windows, macOS &amp; Linux.";
const CHIPS = ["Visual · Source · Split", "26 Mermaid diagram types", "Free &amp; open source"];

// ---- Fonts -----------------------------------------------------------------------------

function font(rel) {
  const file = path.join(root, rel);
  if (!existsSync(file)) {
    throw new Error(`Missing font ${rel}. Run npm install first.`);
  }
  return `data:font/woff2;base64,${readFileSync(file).toString("base64")}`;
}
const fv = "node_modules/@fontsource-variable";

// ---- Background: a fixed constellation of dots, like the site's "Dots" canvas ------------

let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const dots = Array.from({ length: 70 }, () => ({ x: rand() * 1200, y: rand() * 630, r: 1 + rand() * 1.6 }));
let lines = "";
for (let i = 0; i < dots.length; i++) {
  for (let j = i + 1; j < dots.length; j++) {
    const d = Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y);
    if (d < 120) {
      const a = (0.16 * (1 - d / 120)).toFixed(3);
      lines += `<line x1="${dots[i].x.toFixed(1)}" y1="${dots[i].y.toFixed(1)}" x2="${dots[j].x.toFixed(1)}" y2="${dots[j].y.toFixed(1)}" stroke="rgba(165,180,252,${a})" stroke-width="1"/>`;
    }
  }
}
const circles = dots
  .map((d) => `<circle cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="${d.r.toFixed(2)}" fill="rgba(165,180,252,0.42)"/>`)
  .join("");

// ---- Logo mark in its dark-theme colours (LogoMark.tsx and the .lm-* rules in app.css) ----

const logo = `
<svg viewBox="0 0 144 104" width="61" height="44" aria-hidden="true">
  <rect x="4" y="4" width="62" height="96" rx="12" fill="#7fb2e5"/>
  <g stroke="#9fc3e8" stroke-width="6.5" stroke-linecap="round">
    <line x1="16" y1="23" x2="22" y2="35"/><line x1="32" y1="23" x2="38" y2="35"/><line x1="48" y1="23" x2="54" y2="35"/>
  </g>
  <g stroke-width="7" stroke-linecap="round">
    <line x1="16" y1="60" x2="50" y2="60" stroke="#7fb2e5"/>
    <line x1="16" y1="78" x2="40" y2="78" stroke="#f08c00"/>
  </g>
  <rect x="81" y="7" width="56" height="90" rx="10" fill="none" stroke="#7fb2e5" stroke-width="6"/>
  <g stroke-width="8" stroke-linecap="round">
    <line x1="93" y1="30" x2="125" y2="30" stroke="#c2255c"/>
    <line x1="93" y1="52" x2="121" y2="52" stroke="#1c7ed6"/>
    <line x1="93" y1="74" x2="111" y2="74" stroke="#f08c00"/>
  </g>
  <circle cx="72" cy="52" r="8.5" fill="#14161d" stroke="#60a5fa" stroke-width="4.5"/>
</svg>`;

// ---- The page ----------------------------------------------------------------------------

const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face { font-family: Inter; font-weight: 100 900; src: url(${font(`${fv}/inter/files/inter-latin-wght-normal.woff2`)}) format("woff2"); }
@font-face { font-family: Newsreader; font-weight: 200 800; src: url(${font(`${fv}/newsreader/files/newsreader-latin-opsz-normal.woff2`)}) format("woff2"); }
@font-face { font-family: Newsreader; font-style: italic; font-weight: 200 800; src: url(${font(`${fv}/newsreader/files/newsreader-latin-opsz-italic.woff2`)}) format("woff2"); }
@font-face { font-family: "JetBrains Mono"; font-weight: 100 800; src: url(${font(`${fv}/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2`)}) format("woff2"); }
@font-face { font-family: "Noto Serif JP"; font-weight: 900; src: url(${font("src/assets/fonts/noto-serif-jp-ryu-900.woff2")}) format("woff2"); }
* { box-sizing: border-box; margin: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; }
body {
  position: relative;
  background:
    radial-gradient(900px 520px at 8% -10%, rgba(165,180,252,0.13), transparent 60%),
    radial-gradient(700px 480px at 105% 110%, rgba(244,114,182,0.07), transparent 60%),
    #0c0d11;
  color: #ecedf2;
  font-family: Inter, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.fx { position: absolute; inset: 0; }
.ryu {
  position: absolute; right: 36px; top: 50%; transform: translateY(-50%);
  font-family: "Noto Serif JP"; font-weight: 900; font-size: 470px; line-height: 1;
  color: rgba(210,215,240,0.07);
}
.card { position: absolute; inset: 0; padding: 72px 84px; display: flex; flex-direction: column; }
.brand { display: flex; align-items: center; gap: 16px; }
.wordmark { font-weight: 800; font-size: 34px; letter-spacing: -0.03em; }
.wordmark span { color: #60a5fa; }
h1 {
  margin-top: 54px;
  font-family: Newsreader, serif; font-weight: 500; font-size: 88px; line-height: 1.04;
  letter-spacing: -0.03em; font-variation-settings: "opsz" 72;
}
h1 em { font-style: italic; color: #a5b4fc; }
h1 code {
  font-family: "JetBrains Mono", monospace; font-size: 0.72em; font-weight: 500;
  padding: 0 16px; border-radius: 16px; vertical-align: 0.04em;
  background: rgba(21,23,31,0.9); border: 1px solid rgba(232,233,239,0.12);
}
.lead { margin-top: 30px; font-size: 28px; line-height: 1.4; color: #c4c7d6; }
.chips { margin-top: auto; display: flex; gap: 12px; }
.chip {
  padding: 9px 18px; border-radius: 999px; font-size: 19px; font-weight: 500; color: #c4c7d6;
  background: rgba(20,22,29,0.8); border: 1px solid rgba(232,233,239,0.12);
}
</style></head><body>
<svg class="fx" width="1200" height="630" viewBox="0 0 1200 630">${lines}${circles}</svg>
<div class="ryu" aria-hidden="true">流</div>
<div class="card">
  <div class="brand">${logo}<div class="wordmark">markdown<span>-flow</span></div></div>
  <h1>${HEADLINE}</h1>
  <p class="lead">${LEAD}</p>
  <div class="chips">${CHIPS.map((c) => `<span class="chip">${c}</span>`).join("")}</div>
</div>
</body></html>`;

// ---- Finding a browser -------------------------------------------------------------------

function onPath(names) {
  const dirs = (process.env.PATH ?? "").split(path.delimiter).filter(Boolean);
  for (const dir of dirs) {
    for (const name of names) {
      const file = path.join(dir, name);
      if (existsSync(file)) return file;
    }
  }
  return null;
}

function findBrowser() {
  if (process.env.CHROME_PATH) {
    if (existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
    throw new Error(`CHROME_PATH points at ${process.env.CHROME_PATH}, which doesn't exist.`);
  }
  const candidates = {
    win32: [
      `${process.env["ProgramFiles(x86)"]}/Microsoft/Edge/Application/msedge.exe`,
      `${process.env.ProgramFiles}/Microsoft/Edge/Application/msedge.exe`,
      `${process.env.ProgramFiles}/Google/Chrome/Application/chrome.exe`,
      `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
    ],
    darwin: [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
    ],
  }[process.platform] ?? [];
  const found =
    candidates.find((file) => existsSync(file)) ??
    onPath(["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge"]);
  if (!found) {
    throw new Error("No Edge, Chrome or Chromium found. Set CHROME_PATH to one.");
  }
  return found;
}

// ---- Render ------------------------------------------------------------------------------

const browser = findBrowser();
const work = mkdtempSync(path.join(os.tmpdir(), "og-card-"));
const htmlDir = keepHtml ? mkdtempSync(path.join(os.tmpdir(), "og-card-html-")) : work;
const htmlPath = path.join(htmlDir, "og-card.html");
mkdirSync(outDir, { recursive: true });
writeFileSync(htmlPath, html);

const shotPath = path.join(work, "og-card.png");
const args = [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--no-first-run",
  "--force-device-scale-factor=1",
  "--window-size=1200,630",
  "--virtual-time-budget=4000",
  `--user-data-dir=${path.join(work, "profile")}`,
  `--screenshot=${shotPath}`,
  pathToFileURL(htmlPath).href,
];

// On Windows the browser can hand the job to a second process and return before the
// screenshot exists, so wait until the file has appeared and stopped growing.
async function waitForShot(timeoutMs = 30000) {
  let lastSize = -1;
  for (const start = Date.now(); Date.now() - start < timeoutMs; await sleep(250)) {
    const size = existsSync(shotPath) ? statSync(shotPath).size : 0;
    if (size > 0 && size === lastSize) return;
    lastSize = size;
  }
  throw new Error(`${path.basename(browser)} didn't write a screenshot within ${timeoutMs / 1000} s.`);
}

try {
  execFileSync(browser, args, { stdio: "ignore" });
  await waitForShot();
  copyFileSync(shotPath, pngPath);
} finally {
  // The browser may still be shutting down and holding its profile; leftovers in the temp
  // folder are harmless.
  await sleep(500);
  rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}

const png = readFileSync(pngPath);
const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)];
if (w !== 1200 || h !== 630) {
  throw new Error(`Expected a 1200x630 card but got ${w}x${h}.`);
}
console.log(`Wrote ${path.relative(root, pngPath)} (${w}x${h}, ${Math.round(png.length / 1024)} KB)`);
if (keepHtml) {
  console.log(`Kept the page at ${htmlPath}`);
}
