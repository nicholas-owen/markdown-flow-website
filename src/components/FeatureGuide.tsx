import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  FileCode2,
  Keyboard,
  Search,
  X,
} from "lucide-react";
import featuresRaw from "../content/features.md?raw";
import { APP_VERSION_LABEL } from "../version";

const GITHUB_FEATURES_URL =
  "https://github.com/nicholas-owen/markdown-flow/blob/main/FEATURES.md";

type KeyPlatform = "win" | "mac";

type Block =
  | { type: "h3"; id: string; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] };

interface GuideSection {
  id: string;
  title: string;
  blocks: Block[];
  rawText: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function detectPlatform(): KeyPlatform {
  if (typeof navigator === "undefined") return "win";
  return navigator.userAgent.toLowerCase().includes("mac") ? "mac" : "win";
}

/** Only web links leave the page; anything else (javascript:, data:, relative paths) is shown as text. */
function isSafeExternalHref(href: string): boolean {
  try {
    const url = new URL(href);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function isShortcutToken(code: string): boolean {
  return /^(Ctrl|Cmd|Alt|Option|Shift|Esc|Control)(\+[A-Za-z0-9\\,]+)*$/i.test(code);
}

function adaptShortcut(code: string, platform: KeyPlatform): string {
  if (platform === "win") return code;
  // On macOS, switching tabs stays Control+Tab
  if (/^Ctrl\+(Shift\+)?Tab$/i.test(code)) {
    return code.replace(/^Ctrl\+/i, "Control+");
  }
  return code
    .replace(/\bCtrl\b/g, "⌘")
    .replace(/\bAlt\b/g, "⌥")
    .replace(/\bShift\b/g, "⇧");
}

function parseFeaturesMarkdown(md: string): {
  intro: string;
  sections: GuideSection[];
} {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  let intro = "";
  const sections: GuideSection[] = [];
  let current: GuideSection | null = null;
  let i = 0;

  // Skip H1 and gather intro paragraph before first ##
  while (i < lines.length && !lines[i].startsWith("## ")) {
    const line = lines[i].trim();
    if (
      line &&
      !line.startsWith("# ") &&
      !line.startsWith("- [") &&
      !line.startsWith("Shortcuts below")
    ) {
      intro = intro ? `${intro} ${line}` : line;
    }
    i++;
  }

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith("## ")) {
      const title = line.slice(3).trim();
      current = {
        id: slugify(title),
        title,
        blocks: [],
        rawText: title.toLowerCase(),
      };
      sections.push(current);
      i++;
      continue;
    }

    if (!current) {
      i++;
      continue;
    }

    if (line.startsWith("### ")) {
      const text = line.slice(4).trim();
      current.blocks.push({ type: "h3", id: slugify(text), text });
      current.rawText += " " + text.toLowerCase();
      i++;
      continue;
    }

    // Table
    if (line.trim().startsWith("|") && lines[i + 1]?.trim().startsWith("|")) {
      const headers = line
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim());
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const row = lines[i]
          .split("|")
          .slice(1, -1)
          .map((c) => c.trim());
        rows.push(row);
        current.rawText += " " + row.join(" ").toLowerCase();
        i++;
      }
      current.blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Bullet list
    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && lines[i].startsWith("- ")) {
        const item = lines[i].slice(2).trim();
        items.push(item);
        current.rawText += " " + item.toLowerCase();
        i++;
      }
      current.blocks.push({ type: "ul", items });
      continue;
    }

    // Paragraph
    if (line.trim().length > 0) {
      const paraLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim().length > 0 &&
        !lines[i].startsWith("## ") &&
        !lines[i].startsWith("### ") &&
        !lines[i].startsWith("- ") &&
        !lines[i].trim().startsWith("|")
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      const text = paraLines.join(" ");
      current.blocks.push({ type: "p", text });
      current.rawText += " " + text.toLowerCase();
      continue;
    }

    i++;
  }

  return { intro, sections };
}

function renderInlineMarkdown(
  text: string,
  platform: KeyPlatform,
  onNavigateHomeDownload: () => void
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Matches **bold**, [label](url), `code`
  const pattern = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;

  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) {
      nodes.push(text.slice(last, m.index));
    }
    const token = m[0];
    if (token.startsWith("**")) {
      const inner = token.slice(2, -2);
      nodes.push(
        <strong key={key++}>
          {renderInlineMarkdown(inner, platform, onNavigateHomeDownload)}
        </strong>
      );
    } else if (token.startsWith("[")) {
      const lm = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (lm) {
        const [, label, href] = lm;
        if (href === "README.md") {
          nodes.push(
            <button
              key={key++}
              type="button"
              className="guide-inline-link"
              onClick={onNavigateHomeDownload}
            >
              Download &amp; Install
            </button>
          );
        } else if (href.startsWith("#")) {
          nodes.push(
            <a key={key++} href={`#guide-${href.slice(1)}`} className="guide-inline-link">
              {label}
            </a>
          );
        } else if (!isSafeExternalHref(href)) {
          nodes.push(label);
        } else {
          nodes.push(
            <a
              key={key++}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="guide-inline-link"
            >
              {label}
              <ArrowUpRight size={12} />
            </a>
          );
        }
      }
    } else if (token.startsWith("`")) {
      const code = token.slice(1, -1);
      if (isShortcutToken(code)) {
        nodes.push(
          <kbd key={key++} className="guide-kbd">
            {adaptShortcut(code, platform)}
          </kbd>
        );
      } else {
        nodes.push(
          <code key={key++} className="guide-code">
            {code}
          </code>
        );
      }
    }
    last = pattern.lastIndex;
  }

  if (last < text.length) {
    nodes.push(text.slice(last));
  }
  return nodes;
}

export default function FeatureGuide({
  onBackHome,
  onGoDownload,
}: {
  onBackHome: () => void;
  onGoDownload: () => void;
}) {
  const [platform, setPlatform] = useState<KeyPlatform>(() => detectPlatform());
  const [query, setQuery] = useState("");

  const { intro, sections } = useMemo(
    () => parseFeaturesMarkdown(featuresRaw),
    []
  );

  const trimmedQuery = query.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    if (!trimmedQuery) return sections;
    return sections
      .map((sec) => {
        const titleMatches = sec.title.toLowerCase().includes(trimmedQuery);
        if (titleMatches) return sec;

        const matchingBlocks: Block[] = [];
        for (const b of sec.blocks) {
          if (b.type === "table") {
            const rows = b.rows.filter((r) =>
              r.join(" ").toLowerCase().includes(trimmedQuery)
            );
            if (rows.length > 0) {
              matchingBlocks.push({ ...b, rows });
            }
          } else if (b.type === "ul") {
            const items = b.items.filter((it) =>
              it.toLowerCase().includes(trimmedQuery)
            );
            if (items.length > 0) {
              matchingBlocks.push({ type: "ul", items });
            }
          } else if (b.text.toLowerCase().includes(trimmedQuery)) {
            matchingBlocks.push(b);
          }
        }

        if (matchingBlocks.length === 0) return null;
        return { ...sec, blocks: matchingBlocks };
      })
      .filter((s): s is GuideSection => s !== null);
  }, [sections, trimmedQuery]);

  return (
    <div className="guide-page">
      {/* Top Guide Hero Header */}
      <div className="guide-header-card">
        <div className="guide-top-row">
          <button type="button" className="btn-ghost-sm" onClick={onBackHome}>
            <ArrowLeft size={14} /> Back to overview
          </button>

          <div className="guide-source-actions">
            <span className="guide-sync-pill">
              <FileCode2 size={13} /> Synced from canonical FEATURES.md
            </span>
            <a
              href={GITHUB_FEATURES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost-sm"
            >
              View raw on GitHub <ArrowUpRight size={13} />
            </a>
          </div>
        </div>

        <div className="guide-title-row">
          <div>
            <span className="section-kicker">
              <BookOpen size={12} style={{ verticalAlign: "-1px", marginRight: 6 }} />
              COMPLETE FEATURE GUIDE · {APP_VERSION_LABEL}
            </span>
            <h1>Everything in markdown-flow.</h1>
            <p className="guide-intro">
              {renderInlineMarkdown(intro, platform, onGoDownload)}
            </p>
          </div>
        </div>

        {/* Search & Platform Shortcut Bar */}
        <div className="guide-controls-bar">
          <div className="guide-search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Filter features, shortcuts, or any of the 26 Mermaid diagram types (e.g. kanban, gantt, pdf)…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Filter feature guide"
            />
            {query && (
              <button
                type="button"
                className="guide-clear-btn"
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div
            className="guide-os-toggle"
            role="group"
            aria-label="Keyboard shortcut platform"
          >
            <Keyboard size={14} className="guide-os-icon" />
            <button
              type="button"
              className={platform === "win" ? "is-active" : ""}
              onClick={() => setPlatform("win")}
            >
              Windows / Linux
            </button>
            <button
              type="button"
              className={platform === "mac" ? "is-active" : ""}
              onClick={() => setPlatform("mac")}
            >
              macOS (⌘)
            </button>
          </div>
        </div>
      </div>

      {/* Two-column Guide Layout */}
      <div className="guide-layout">
        {/* Sticky Sidebar TOC */}
        <aside className="guide-toc" aria-label="Guide chapters">
          <div className="guide-toc-inner">
            <span className="guide-toc-title">On this page</span>
            <ul>
              {sections.map((sec) => {
                const isVisible = filteredSections.some((f) => f.id === sec.id);
                return (
                  <li key={sec.id} className={!isVisible ? "is-muted" : ""}>
                    <a href={`#guide-${sec.id}`}>{sec.title}</a>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* Rendered Chapters */}
        <div className="guide-content">
          {filteredSections.length === 0 ? (
            <div className="guide-empty">
              <p>
                No sections or diagram entries matched <strong>&ldquo;{query}&rdquo;</strong>.
              </p>
              <button type="button" className="btn-ghost-sm" onClick={() => setQuery("")}>
                Clear filter
              </button>
            </div>
          ) : (
            filteredSections.map((sec) => (
              <article key={sec.id} id={`guide-${sec.id}`} className="guide-section-card">
                <h2>{sec.title}</h2>
                {sec.blocks.map((block, bIdx) => {
                  if (block.type === "h3") {
                    return (
                      <h3 key={bIdx} id={`guide-${block.id}`}>
                        {block.text}
                      </h3>
                    );
                  }
                  if (block.type === "p") {
                    return (
                      <p key={bIdx}>
                        {renderInlineMarkdown(block.text, platform, onGoDownload)}
                      </p>
                    );
                  }
                  if (block.type === "ul") {
                    return (
                      <ul key={bIdx} className="guide-ul">
                        {block.items.map((item, liIdx) => (
                          <li key={liIdx}>
                            {renderInlineMarkdown(item, platform, onGoDownload)}
                          </li>
                        ))}
                      </ul>
                    );
                  }
                  if (block.type === "table") {
                    return (
                      <div key={bIdx} className="guide-table-wrap">
                        <table className="guide-table">
                          <thead>
                            <tr>
                              {block.headers.map((h, hi) => (
                                <th key={hi}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {block.rows.map((row, ri) => (
                              <tr key={ri}>
                                {row.map((cell, ci) => (
                                  <td key={ci}>
                                    {renderInlineMarkdown(cell, platform, onGoDownload)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  }
                  return null;
                })}
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
