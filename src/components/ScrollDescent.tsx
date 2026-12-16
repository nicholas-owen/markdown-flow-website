import { useEffect, useRef, useState } from "react";
import { Layers, ArrowDown } from "lucide-react";

interface DescentLayer {
  depth: string;
  meters: number;
  tag: string;
  shortLabel: string;
  colorLight: string;
  colorDark: string;
  title: string;
  body: string;
  code: string;
  meta: string;
}

const LAYERS: DescentLayer[] = [
  {
    depth: "0m",
    meters: 0,
    tag: "SURFACE · CALM PROSE",
    shortLabel: "Prose",
    colorLight: "#0284c7",
    colorDark: "#38bdf8",
    title: "What you see when you write",
    body: "Clean Newsreader typography on warm sumi paper or quiet obsidian. Zero chrome, zero popups—just your words until you summon a tool.",
    code: `# Welcome to markdown-flow\nWrite calmly. Your file stays ordinary Markdown.`,
    meta: "Focus Mode · Typewriter Scroll · Paragraph Dimming",
  },
  {
    depth: "100m",
    meters: 100,
    tag: "LAYER 2 · SYNCED SPLIT ENGINE",
    shortLabel: "Split",
    colorLight: "#4f46e5",
    colorDark: "#818cf8",
    title: "Milkdown ↔ CodeMirror 6 in lockstep",
    body: "Peel back the surface and both editors mirror scroll position, active line, and text selections—without ever reformatting your file on open.",
    code: `Source (Ctrl+1)  ⇄  Split (Ctrl+2)  ⇄  Visual (Ctrl+3)\n// Round-trip safe across CommonMark + GFM + KaTeX`,
    meta: "ProseMirror + CodeMirror 6 · Live Selection Mirror",
  },
  {
    depth: "200m",
    meters: 200,
    tag: "LAYER 3 · VISUAL MERMAID AST",
    shortLabel: "Mermaid",
    colorLight: "#059669",
    colorDark: "#34d399",
    title: "Click any shape. Mutate clean syntax.",
    body: "26 Mermaid diagram types parse into clickable targets. Every visual edit renders and validates before updating ordinary GitHub-compatible Mermaid code.",
    code: `flowchart LR\n  A(["Write .md"]) ==> B("Click Shape") --> C{"Valid Mermaid?"}`,
    meta: "Mermaid 12 + ELK / Dagre · Offline Font Awesome Icons",
  },
  {
    depth: "300m",
    meters: 300,
    tag: "LAYER 4 · GITHUB PROPOSALS",
    shortLabel: "GitHub",
    colorLight: "#7c3aed",
    colorDark: "#c084fc",
    title: "Safe team collaboration, without Git",
    body: "Sign in via GitHub Device Login when you choose. Edits save to a proposal on your own branch with a draft pull request—never touching main.",
    code: `Viewing (main)  →  Save  →  Draft (mf/you/update-notes)\n// Send for review when ready · OS keychain token`,
    meta: "Optional · Scoped to Selected Repos · Never Overwrites main",
  },
  {
    depth: "400m",
    meters: 400,
    tag: "LAYER 5 · LOCAL PRIVACY SHIELD",
    shortLabel: "Privacy",
    colorLight: "#d97706",
    colorDark: "#fbbf24",
    title: "Blocked web images & guarded links",
    body: "Opening a note never phones home. Remote images wait behind a host placeholder until you click Show, and plain link clicks never launch a browser by accident.",
    code: `WEB_IMAGES = "block-by-default" // per-host session allow\nTELEMETRY  = false              // zero tracking`,
    meta: "Per-Host Image Allowlist · Ctrl+Click Link Guard",
  },
  {
    depth: "500m",
    meters: 500,
    tag: "CORE · RUST + TAURI 2 METAL",
    shortLabel: "Rust Core",
    colorLight: "#db2777",
    colorDark: "#f472b6",
    title: "Atomic writes & native desktop speed",
    body: "At the bottom sits a lean Rust shell writing complete temporary files before replacing the original—so a crash or full disk never leaves half a note behind.",
    code: `pub fn save_atomic(path: &Path, bytes: &[u8]) -> io::Result<()>\n// Native WebView2 · WKWebView · WebKitGTK`,
    meta: "Tauri 2 (Rust) · Crash Recovery · Signed Updates",
  },
];

export default function ScrollDescent() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const stickyTop = 84;
      const scrollable = el.offsetHeight - window.innerHeight + stickyTop;
      if (scrollable <= 0) return;
      const raw = (stickyTop - rect.top) / scrollable;
      const clamped = Math.min(1, Math.max(0, raw));
      setProgress(clamped);
      const idx = Math.min(LAYERS.length - 1, Math.floor(clamped * LAYERS.length));
      setActiveIdx(idx);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const jumpToLayer = (idx: number) => {
    const el = trackRef.current;
    if (!el) return;
    const stickyTop = 84;
    const scrollable = el.offsetHeight - window.innerHeight + stickyTop;
    if (scrollable <= 0) {
      setActiveIdx(idx);
      setProgress(idx / (LAYERS.length - 1));
      return;
    }
    const targetTop =
      el.getBoundingClientRect().top +
      window.scrollY -
      stickyTop +
      (idx / (LAYERS.length - 1)) * scrollable;
    window.scrollTo({ top: targetTop, behavior: "smooth" });
  };

  const layer = LAYERS[activeIdx];
  const depthMeters = Math.round(progress * 500);
  const ringScaleA = (0.88 + progress * 0.34).toFixed(3);
  const ringRotA = (progress * 32).toFixed(1);
  const ringScaleB = (1.22 - progress * 0.28).toFixed(3);
  const ringRotB = (-progress * 24).toFixed(1);

  return (
    <div ref={trackRef} className="descent-track">
      <div className="descent-sticky">
        <div className="section-header-split descent-header">
          <div>
            <span className="section-kicker">04 · UNDER THE HOOD</span>
            <h2>
              Scroll down to <em>peel open</em> the app.
            </h2>
          </div>
          <p>
            From calm Newsreader prose down to the bare-metal Rust shell. Scroll through the
            chamber below—or click any depth marker—to inspect every layer of markdown-flow.
          </p>
        </div>

        <div
          className="descent-chamber"
          style={
            {
              "--descent-light": layer.colorLight,
              "--descent-dark": layer.colorDark,
            } as React.CSSProperties
          }
        >
          {/* Top HUD */}
          <div className="descent-hud">
            <span className="descent-hud-label">
              <Layers size={14} /> Scroll to delve deeper into the app
            </span>
            <div className="descent-meter">
              <span className="descent-meter-bar">
                <span style={{ width: `${Math.round(progress * 100)}%` }} />
              </span>
              <span className="descent-meter-readout">
                DEPTH <strong>{depthMeters}m</strong> / 500m
              </span>
            </div>
          </div>

          {/* Concentric Architectural Wireframe Rings + Active Layer Card */}
          <div className="descent-stage">
            <div
              className="descent-ring descent-ring-a"
              aria-hidden="true"
              style={{ transform: `scale(${ringScaleA}) rotate(${ringRotA}deg)` }}
            />
            <div
              className="descent-ring descent-ring-b"
              aria-hidden="true"
              style={{ transform: `scale(${ringScaleB}) rotate(${ringRotB}deg)` }}
            />

            <div className="descent-card">
              <div className="descent-layer-tag">
                {layer.depth} · {layer.tag}
              </div>
              <h3>{layer.title}</h3>
              <p>{layer.body}</p>
              <pre className="descent-code">
                <code>{layer.code}</code>
              </pre>
              <div className="descent-meta">{layer.meta}</div>
            </div>
          </div>

          {/* Bottom Interactive Depth Selector */}
          <div className="descent-footer">
            <div className="descent-pills" role="tablist" aria-label="Architecture depth layers">
              {LAYERS.map((l, i) => (
                <button
                  key={l.depth}
                  type="button"
                  role="tab"
                  aria-selected={i === activeIdx}
                  className={`descent-pill ${i === activeIdx ? "is-active" : ""}`}
                  onClick={() => jumpToLayer(i)}
                >
                  <span>{l.depth}</span>
                  <span className="descent-pill-name">{l.shortLabel}</span>
                </button>
              ))}
            </div>
            <span className="descent-scroll-cue" aria-hidden="true">
              <ArrowDown size={13} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
