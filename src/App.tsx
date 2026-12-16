import { useEffect, useLayoutEffect, useState } from "react";
import {
  Sun,
  Moon,
  Sparkles,
  Download,
  Github,
  ArrowUpRight,
  Cpu,
  Layers,
  ShieldCheck,
} from "lucide-react";
import LogoMark from "./components/LogoMark";
import BackgroundCanvas, { type BgFxMode } from "./components/BackgroundCanvas";
import InteractiveWorkbench from "./components/InteractiveWorkbench";
import DiagramStudio from "./components/DiagramStudio";
import FocusPreview from "./components/FocusPreview";
import PrivacyShowcase from "./components/PrivacyShowcase";
import DownloadHub from "./components/DownloadHub";
import CommandPalette from "./components/CommandPalette";
import FeatureGuide, { type GuideTab } from "./components/FeatureGuide";
import ScrollDescent from "./components/ScrollDescent";
import { APP_VERSION_LABEL } from "./version";
import { shortcut } from "./platform";

const REPO_URL = "https://github.com/nicholas-owen/markdown-flow";
const RELEASES_URL = `${REPO_URL}/releases/latest`;

type PageView = "home" | "guide";
type Theme = "light" | "dark";

const THEME_KEY = "mf-theme";

// Dark unless the visitor picked light before. index.html applies the same choice before first paint.
function getInitialTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function getInitialPage(): PageView {
  if (typeof window === "undefined") return "home";
  return window.location.hash.startsWith("#guide") ? "guide" : "home";
}

function getInitialGuideTab(): GuideTab {
  if (typeof window === "undefined") return "features";
  const hash = window.location.hash;
  if (hash.startsWith("#guide/diagrams")) return "diagrams";
  if (hash.startsWith("#guide/github")) return "github";
  return "features";
}

const PRIVACY_HEADLINES = [
  <>
    Local by default. <em>GitHub when you choose.</em>
  </>,
  <>
    Your files stay yours—<em>on disk or on GitHub.</em>
  </>,
  <>
    Your files, <em>wherever</em> you keep them.
  </>,
];

const STACK_CREDITS = [
  { name: "Tauri 2 (Rust)", role: "Native desktop shell" },
  { name: "Milkdown", role: "Visual ProseMirror editor" },
  { name: "CodeMirror 6", role: "Plain Markdown source" },
  { name: "Mermaid 12", role: "26 diagram types + ELK" },
  { name: "KaTeX", role: "Typeset maths" },
  { name: "Inter · Newsreader · JetBrains Mono", role: "Typography" },
];

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => getInitialTheme());
  const [fxMode, setFxMode] = useState<BgFxMode>("dots");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [page, setPage] = useState<PageView>(() => getInitialPage());
  const [guideTab, setGuideTab] = useState<GuideTab>(() => getInitialGuideTab());
  const [pendingGuideAnchor, setPendingGuideAnchor] = useState<string | null>(null);
  const [privacyHeadlineIdx, setPrivacyHeadlineIdx] = useState(0);
  const [privacyPaused, setPrivacyPaused] = useState(false);

  useEffect(() => {
    if (privacyPaused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setPrivacyHeadlineIdx((i) => (i + 1) % PRIVACY_HEADLINES.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [privacyPaused]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* storage blocked: the choice lasts for this visit only */
    }
  }, [theme]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const onScroll = () => {
      const y = Math.min(480, window.scrollY);
      document.documentElement.style.setProperty("--hero-parallax", `${(y * 0.14).toFixed(1)}px`);
      document.documentElement.style.setProperty("--wb-parallax", `${(-y * 0.06).toFixed(1)}px`);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith("#guide/diagrams")) {
        setPage("guide");
        setGuideTab("diagrams");
      } else if (hash.startsWith("#guide/github")) {
        setPage("guide");
        setGuideTab("github");
      } else if (hash.startsWith("#guide")) {
        setPage("guide");
        setGuideTab("features");
      } else {
        setPage("home");
      }
    };
    window.addEventListener("hashchange", syncFromHash);
    window.addEventListener("popstate", syncFromHash);
    return () => {
      window.removeEventListener("hashchange", syncFromHash);
      window.removeEventListener("popstate", syncFromHash);
    };
  }, []);

  const openGuide = (tab: GuideTab = "features", anchor?: string) => {
    setPage("guide");
    setGuideTab(tab);
    const targetHash =
      tab === "diagrams"
        ? "#guide/diagrams"
        : tab === "github"
          ? "#guide/github"
          : "#guide";
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, "", targetHash);
    }
    if (anchor) {
      setPendingGuideAnchor(anchor);
    } else {
      setPendingGuideAnchor(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const navigateHomeSection = (sectionId?: string) => {
    const targetHash = sectionId ? `#${sectionId}` : "#top";
    if (page !== "home") {
      setPage("home");
      window.history.pushState(null, "", targetHash);
      setTimeout(() => {
        if (sectionId) {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }, 40);
    } else if (sectionId) {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const cycleFx = () => {
    setFxMode((m) => (m === "sumi" ? "dots" : m === "dots" ? "off" : "sumi"));
  };

  return (
    <div className="site-root">
      <BackgroundCanvas mode={fxMode} theme={theme} />

      {/* Floating Editorial Navigation */}
      <header className="nav-wrap">
        <nav className="nav-bar" aria-label="Main navigation">
          <a
            href="#top"
            className="nav-brand"
            onClick={(e) => {
              e.preventDefault();
              navigateHomeSection();
            }}
          >
            <LogoMark size={22} />
            <span className="nav-wordmark">
              markdown<span>-flow</span>
            </span>
          </a>

          <div className="nav-links">
            <a
              href="#workbench"
              onClick={(e) => {
                e.preventDefault();
                navigateHomeSection("workbench");
              }}
            >
              Workbench
            </a>
            <a
              href="#diagrams"
              onClick={(e) => {
                e.preventDefault();
                navigateHomeSection("diagrams");
              }}
            >
              Diagrams
            </a>
            <a
              href="#focus"
              onClick={(e) => {
                e.preventDefault();
                navigateHomeSection("focus");
              }}
            >
              Focus
            </a>
            <a
              href="#privacy"
              onClick={(e) => {
                e.preventDefault();
                navigateHomeSection("privacy");
              }}
            >
              Privacy
            </a>
            <a
              href="#guide"
              className={page === "guide" ? "is-active" : ""}
              onClick={(e) => {
                e.preventDefault();
                openGuide(page === "guide" ? guideTab : "features");
              }}
            >
              Guides
            </a>
          </div>

          <div className="nav-actions">
            <button
              type="button"
              className="nav-chip"
              onClick={cycleFx}
              title="Cycle background animation (Sumi-e / Dots / Off)"
            >
              <Sparkles size={14} />
              <span className="nav-chip-label">
                {fxMode === "sumi" ? "流 Sumi-e" : fxMode === "dots" ? "Dots" : "FX Off"}
              </span>
            </button>

            <button
              type="button"
              className="nav-icon-btn"
              onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              title="Toggle Light / Dark theme"
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>

            <a
              href="#download"
              className="nav-download-btn"
              onClick={(e) => {
                e.preventDefault();
                navigateHomeSection("download");
              }}
            >
              <Download size={14} />
              <span>
                Get <span className="nav-download-version">{APP_VERSION_LABEL}</span>
              </span>
            </a>
          </div>
        </nav>
      </header>

      <main id="top" className="site-main">
        {page === "guide" ? (
          <FeatureGuide
            theme={theme}
            activeTab={guideTab}
            pendingAnchor={pendingGuideAnchor}
            onClearPendingAnchor={() => setPendingGuideAnchor(null)}
            onSelectTab={(tab, anchor) => openGuide(tab, anchor)}
            onBackHome={() => navigateHomeSection()}
            onGoDownload={() => navigateHomeSection("download")}
          />
        ) : (
          <>
        {/* Hero Section */}
        <section className="hero-section">
          <div className="hero-eyebrow">
            <span className="kanji-seal" aria-hidden="true">
              流
            </span>
            <span>Local-first visual Markdown · Windows, macOS &amp; Linux</span>
            <span className="eyebrow-dot" />
            <span className="hero-eyebrow-version">{APP_VERSION_LABEL} · AGPL-3.0</span>
          </div>

          <h1 className="hero-title">
            Ordinary <code>.md</code> files.
            <br />
            <em>Flowing</em> into form.
          </h1>

          <p className="hero-lead">
            Write in a calm visual editor, plain Markdown, or both side by side—with synced
            scrolling, click-to-edit Mermaid diagrams, inline notes, and zero cloud lock-in.
            Built with Rust and Tauri 2 so it stays fast and yours forever.
          </p>

          <div className="hero-cta-row">
            <a href="#download" className="btn-primary-lg">
              <Download size={18} />
              <span>Download Free</span>
            </a>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary-lg"
            >
              <Github size={17} />
              <span>View Source on GitHub</span>
              <ArrowUpRight size={15} />
            </a>
          </div>

          <div className="hero-metrics">
            <div className="metric-item">
              <Cpu size={15} />
              <span>Native Tauri 2 + Rust shell</span>
            </div>
            <div className="metric-item">
              <Layers size={15} />
              <span>26 Mermaid types editable by click</span>
            </div>
            <div className="metric-item">
              <ShieldCheck size={15} />
              <span>Zero telemetry · plain .md on disk</span>
            </div>
          </div>
        </section>

        {/* Section 1: Interactive Workbench */}
        <section id="workbench" className="section-block workbench-section">
          <div className="section-header-split">
            <div>
              <span className="section-kicker">01 · THREE VIEWS, ONE FILE</span>
              <h2>Source, Split, or Visual—never rewriting behind your back.</h2>
            </div>
            <p>
              Opening a file or switching views leaves your Markdown untouched. Try editing the
              source below, checking off tasks, clicking the inline note bubble, or pressing{" "}
              <kbd>{shortcut("1")}</kbd> / <kbd>{shortcut("2")}</kbd> /{" "}
              <kbd>{shortcut("3")}</kbd> inside the window.
            </p>
          </div>

          <div className="wb-parallax-group">
            <div className="playground-cue">
              <span className="playground-dot" aria-hidden="true" />
              <strong>Live playground · Have a go:</strong>
              <span>edit the Markdown in Source, tick checkboxes, or click the Note bubble below.</span>
            </div>

            <InteractiveWorkbench onOpenPalette={() => setPaletteOpen(true)} />
          </div>
        </section>

        {/* Section 2: Interactive Visual Mermaid Editor */}
        <section id="diagrams" className="section-block">
          <div className="section-header-split">
            <div>
              <span className="section-kicker">02 · VISUAL DIAGRAM EDITING</span>
              <h2>
                Click a diagram. <em>Write clean Mermaid.</em>
              </h2>
            </div>
            <p>
              Edit 26 Mermaid diagram types right inside Visual view—shapes, connectors,
              slices, Gantt tasks, Kanban cards, and colours. Every edit validates before saving and
              writes ordinary, GitHub-compatible Mermaid code.
            </p>
          </div>

          <div className="playground-cue">
            <span className="playground-dot" aria-hidden="true" />
            <strong>Live playground · Have a go:</strong>
            <span>click any shape or connector to change its text, geometry, or colour.</span>
          </div>

          <DiagramStudio />
        </section>

        {/* Section 3: Focus Mode */}
        <section id="focus" className="section-block">
          <div className="section-header-split">
            <div>
              <span className="section-kicker">03 · FOCUS MODE (CTRL+SHIFT+ENTER)</span>
              <h2>
                Step into a <em>quiet</em> column.
              </h2>
            </div>
            <p>
              When you just want to write, every panel disappears. A single column of Newsreader
              serif stays anchored with typewriter scrolling, paragraph dimming, a live word goal
              ring, and a quiet timer that fades as you type.
            </p>
          </div>

          <div className="playground-cue">
            <span className="playground-dot" aria-hidden="true" />
            <strong>Live playground · Have a go:</strong>
            <span>click any paragraph to focus it, or type in the last one to watch the word-goal ring fill.</span>
          </div>

          <FocusPreview />
        </section>

        {/* Section 4: The Descent — Scroll-to-Delve Architecture */}
        <section id="descent" className="section-block descent-section">
          <ScrollDescent />
        </section>

        {/* Section 5: Privacy & Local-First Craft */}
        <section id="privacy" className="section-block">
          <div className="section-header-split">
            <div>
              <span className="section-kicker">05 · PRIVACY &amp; CRAFT</span>
              <h2
                className="cycling-headline"
                onMouseEnter={() => setPrivacyPaused(true)}
                onMouseLeave={() => setPrivacyPaused(false)}
              >
                {PRIVACY_HEADLINES.map((headline, idx) => (
                  <span
                    key={idx}
                    className={`cycling-headline-item ${idx === privacyHeadlineIdx ? "is-active" : ""}`}
                    aria-hidden={idx !== privacyHeadlineIdx}
                  >
                    {headline}
                  </span>
                ))}
              </h2>
            </div>
            <p>
              No account required, no telemetry, and no proprietary database. Keep notes as
              ordinary <code>.md</code> files on your own disk—or sign in to GitHub when you
              choose, reaching only the repositories you select and saving safely through
              reviewable proposals.
            </p>
          </div>

          <PrivacyShowcase onOpenGithubGuide={() => openGuide("github")} />
        </section>

        {/* Section 6: Cross-Platform Download Hub */}
        <section id="download" className="section-block download-section">
          <div className="section-header-center">
            <span className="section-kicker">06 · CROSS-PLATFORM DESKTOP APP</span>
            <h2>
              Native on Windows, macOS &amp; <em>Linux.</em>
            </h2>
            <p>
              Free, open-source software under AGPL-3.0. Every release is built transparently via
              GitHub Actions with SHA256 checksums and signed provenance attestations.
            </p>
          </div>

          <DownloadHub />
        </section>
          </>
        )}
      </main>

      {/* Editorial Footer */}
      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand-col">
            <div className="footer-brand-row">
              <LogoMark size={24} />
              <span className="nav-wordmark">
                markdown<span>-flow</span>
              </span>
              <span className="footer-kanji" aria-hidden="true">
                流
              </span>
            </div>
            <p className="footer-tagline">
              Created by Nicholas Owen. Free software under GNU AGPL-3.0. Your documents and exports
              belong strictly to you.
            </p>
            <div className="footer-links">
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                GitHub Repository
              </a>
              <a href={RELEASES_URL} target="_blank" rel="noopener noreferrer">
                Latest Release ({APP_VERSION_LABEL})
              </a>
              <a
                href="#guide"
                onClick={(e) => {
                  e.preventDefault();
                  openGuide("features");
                }}
              >
                Feature Guide
              </a>
              <a
                href="#guide/github"
                onClick={(e) => {
                  e.preventDefault();
                  openGuide("github");
                }}
              >
                GitHub team guide
              </a>
              <a
                href="#guide/diagrams"
                onClick={(e) => {
                  e.preventDefault();
                  openGuide("diagrams");
                }}
              >
                Diagram gallery
              </a>
              <a
                href={`${REPO_URL}/security/advisories/new`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Report a Vulnerability
              </a>
            </div>
          </div>

          <div className="footer-stack-col">
            <span className="footer-stack-title">Crafted with open foundations</span>
            <div className="footer-stack-grid">
              {STACK_CREDITS.map((c) => (
                <div key={c.name} className="stack-item">
                  <strong>{c.name}</strong>
                  <span>{c.role}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </footer>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
        fxMode={fxMode}
        onChangeFx={setFxMode}
        onOpenGuide={openGuide}
        onNavigateSection={navigateHomeSection}
      />
    </div>
  );
}
