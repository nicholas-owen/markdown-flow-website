import { useEffect, useMemo, useRef, useState } from "react";
import {
  FileText,
  ListTree,
  SlidersHorizontal,
  MessageSquareText,
  Search,
  Sparkles,
  Download,
  Lock,
  RotateCcw,
} from "lucide-react";
import LogoMark from "./LogoMark";
import { shortcut } from "../platform";

type ViewMode = "source" | "split" | "visual";
type RailPanel = "files" | "outline" | "properties" | "notes";

interface DocTab {
  id: string;
  filename: string;
  frontMatter: { key: string; value: string }[];
  content: string;
}

const INITIAL_DOCS: DocTab[] = [
  {
    id: "welcome",
    filename: "welcome.md",
    frontMatter: [
      { key: "title", value: "Welcome to markdown-flow" },
      { key: "status", value: "local-first" },
      { key: "updated", value: "2026-12-10" },
      { key: "tags", value: "notes, writing, mermaid" },
    ],
    content: `# Welcome to markdown-flow

A **fast**, local-first visual Markdown editor. Your notes stay ordinary \`.md\` files on your own disk — never locked inside a database.

<!-- Inline notes live as standard HTML comments: hidden in exports, clickable here. -->

## Try editing right here

- [x] Switch between Source, Split and Visual
- [x] Click a note bubble to read its comment
- [ ] Link notes with [[architecture]] and inspect backlinks

> Edit in Source or Split. Scrolling, selections, and plain Markdown stay cleanly in sync.

| View | Shortcut | Purpose |
| --- | --- | --- |
| Source | Ctrl+1 | Plain Markdown in CodeMirror 6 |
| Split | Ctrl+2 | Side-by-side with live sync |
| Visual | Ctrl+3 | Formatted editing in Milkdown |

Inline maths like $E = mc^2$ renders cleanly, while a price like $5 stays as typed.

\`\`\`ts
const note = await flow.open("welcome.md");
// Saved atomically — never half a file.
\`\`\``,
  },
  {
    id: "architecture",
    filename: "architecture.md",
    frontMatter: [
      { key: "title", value: "Local-First Architecture" },
      { key: "shell", value: "Tauri 2 (Rust)" },
      { key: "licence", value: "AGPL-3.0" },
    ],
    content: `# Local-First Architecture

Built on **Tauri 2** and Rust so it launches fast and uses a fraction of an Electron app's memory across Windows, macOS and Linux.

<!-- Remember to verify SHA256SUMS and GitHub build provenance on release day. -->

## Core guarantees

- [x] Atomic writes prevent partial files on crash
- [x] External-change conflict resolution
- [x] Web images blocked until you click Show

Backlinks automatically connect [[welcome]] without adding proprietary syntax to your files.

\`\`\`rust
// Zero telemetry. Zero cloud lock-in.
pub fn save_atomic(path: &Path, bytes: &[u8]) -> io::Result<()>
\`\`\``,
  },
];

interface ParsedNote {
  index: number;
  text: string;
}

function extractHeadings(md: string): { level: number; text: string }[] {
  return md
    .split("\n")
    .filter((l) => /^#{1,3}\s+/.test(l))
    .map((l) => {
      const m = l.match(/^(#{1,3})\s+(.*)$/);
      return { level: m ? m[1].length : 1, text: m ? m[2].trim() : l };
    });
}

function extractNotes(md: string): ParsedNote[] {
  const notes: ParsedNote[] = [];
  const regex = /<!--\s*([\s\S]*?)\s*-->/g;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = regex.exec(md)) !== null) {
    notes.push({ index: i++, text: m[1].trim() });
  }
  return notes;
}

function renderInline(
  text: string,
  onWikiClick: (target: string) => void
): React.ReactNode[] {
  // Tokenize bold, inline code, wiki links, math ($...$ non-currency)
  const parts: React.ReactNode[] = [];
  const pattern =
    /(\*\*[^*]+\*\*|`[^`]+`|\[\[[^\]]+\]\]|\$(?![0-9]+(?:\s|$))[^$]+\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**")) {
      parts.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("`")) {
      parts.push(
        <code key={key++} className="wb-inline-code">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[[")) {
      const target = token.slice(2, -2);
      parts.push(
        <button
          key={key++}
          type="button"
          className="wb-wikilink"
          onClick={() => onWikiClick(target)}
          title={`Open ${target}.md`}
        >
          {target}
        </button>
      );
    } else if (token.startsWith("$")) {
      const expr = token.slice(1, -1);
      parts.push(
        <span key={key++} className="wb-math" title="Rendered via KaTeX">
          {expr === "E = mc^2" ? (
            <>
              <em>E</em> = <em>mc</em>
              <sup>2</sup>
            </>
          ) : (
            expr
          )}
        </span>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export default function InteractiveWorkbench({
  onOpenPalette,
}: {
  onOpenPalette: () => void;
}) {
  const [docs, setDocs] = useState<DocTab[]>(INITIAL_DOCS);
  const [activeId, setActiveId] = useState<string>("welcome");
  // Split is too cramped to type in on a phone, so narrow screens start in Visual
  const [view, setView] = useState<ViewMode>(() =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 700px)").matches
      ? "visual"
      : "split"
  );
  const [rail, setRail] = useState<RailPanel>("files");
  const [openNoteIdx, setOpenNoteIdx] = useState<number | null>(0);

  const sourceRef = useRef<HTMLTextAreaElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const syncLockRef = useRef<"source" | "visual" | null>(null);
  const syncRafRef = useRef<number>(0);

  const syncScroll = (from: "source" | "visual") => {
    if (view !== "split") return;
    if (syncLockRef.current && syncLockRef.current !== from) return;

    const src = from === "source" ? sourceRef.current : visualRef.current;
    const dst = from === "source" ? visualRef.current : sourceRef.current;
    if (!src || !dst) return;

    const srcMax = src.scrollHeight - src.clientHeight;
    const dstMax = dst.scrollHeight - dst.clientHeight;
    if (srcMax <= 0 || dstMax <= 0) return;

    syncLockRef.current = from;
    const ratio = src.scrollTop / srcMax;
    dst.scrollTop = ratio * dstMax;

    cancelAnimationFrame(syncRafRef.current);
    syncRafRef.current = requestAnimationFrame(() => {
      syncLockRef.current = null;
    });
  };

  useEffect(() => {
    return () => cancelAnimationFrame(syncRafRef.current);
  }, []);

  const activeDoc = docs.find((d) => d.id === activeId) ?? docs[0];
  const headings = useMemo(() => extractHeadings(activeDoc.content), [activeDoc.content]);
  const notes = useMemo(() => extractNotes(activeDoc.content), [activeDoc.content]);

  // The app's shortcuts work only while focus is inside this window, so the rest of the
  // page keeps the browser's own Ctrl/⌘+1–3 (switch tab). Ctrl/⌘+P is left alone
  // everywhere: it prints, and the palette opens from its button instead.
  const onShellKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
    const key = e.key.toLowerCase();
    const views: Record<string, ViewMode> = { "1": "source", "2": "split", "3": "visual" };
    if (views[key]) {
      e.preventDefault();
      setView(views[key]);
    }
  };

  const updateContent = (next: string) => {
    setDocs((prev) =>
      prev.map((d) => (d.id === activeId ? { ...d, content: next } : d))
    );
  };

  const toggleTaskLine = (lineIdx: number) => {
    const lines = activeDoc.content.split("\n");
    const line = lines[lineIdx];
    if (!line) return;
    if (line.includes("- [x]")) {
      lines[lineIdx] = line.replace("- [x]", "- [ ]");
    } else if (line.includes("- [ ]")) {
      lines[lineIdx] = line.replace("- [ ]", "- [x]");
    }
    updateContent(lines.join("\n"));
  };

  const handleWikiClick = (target: string) => {
    const found = docs.find(
      (d) =>
        d.id.toLowerCase() === target.toLowerCase() ||
        d.filename.replace(/\.md$/, "").toLowerCase() === target.toLowerCase()
    );
    if (found) {
      setActiveId(found.id);
      setOpenNoteIdx(null);
    }
  };

  const renderVisualBlocks = () => {
    const lines = activeDoc.content.split("\n");
    const elements: React.ReactNode[] = [];
    let i = 0;
    let noteCounter = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Code block
      if (line.trim().startsWith("```")) {
        const lang = line.trim().slice(3) || "text";
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          codeLines.push(lines[i]);
          i++;
        }
        i++; // skip closing ```
        elements.push(
          <div key={`code-${i}`} className="wb-code-block">
            <span className="wb-code-lang">{lang}</span>
            <pre>
              <code>{codeLines.join("\n")}</code>
            </pre>
          </div>
        );
        continue;
      }

      // Inline note comment
      if (line.trim().startsWith("<!--") && line.trim().endsWith("-->")) {
        const noteText = line.trim().slice(4, -3).trim();
        const idx = noteCounter++;
        const isOpen = openNoteIdx === idx;
        elements.push(
          <div key={`note-${i}`} className="wb-note-anchor">
            <button
              type="button"
              className={`wb-note-bubble ${isOpen ? "is-open" : ""}`}
              onClick={() => setOpenNoteIdx(isOpen ? null : idx)}
            >
              <MessageSquareText size={13} />
              <span>Note</span>
            </button>
            {isOpen && (
              <div className="wb-note-popover">
                <div className="wb-note-popover-head">
                  <span>Inline comment · hidden in exports</span>
                  <button type="button" onClick={() => setOpenNoteIdx(null)}>
                    ×
                  </button>
                </div>
                <p>{noteText}</p>
              </div>
            )}
          </div>
        );
        i++;
        continue;
      }

      // Table
      if (line.trim().startsWith("|") && lines[i + 1]?.trim().startsWith("|")) {
        const headerCells = line
          .split("|")
          .slice(1, -1)
          .map((c) => c.trim());
        i += 2; // skip header & separator
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith("|")) {
          rows.push(
            lines[i]
              .split("|")
              .slice(1, -1)
              .map((c) => c.trim())
          );
          i++;
        }
        elements.push(
          <div key={`tbl-${i}`} className="wb-table-wrap">
            <table className="wb-table">
              <thead>
                <tr>
                  {headerCells.map((h, ci) => (
                    <th key={ci}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, ri) => (
                  <tr key={ri}>
                    {r.map((cell, ci) => (
                      <td key={ci}>{renderInline(cell, handleWikiClick)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      // Task list item
      if (/^-\s+\[(x| )\]\s+/i.test(line)) {
        const checked = /^-\s+\[x\]/i.test(line);
        const text = line.replace(/^-\s+\[(x| )\]\s+/i, "");
        const currentIdx = i;
        elements.push(
          <label key={`task-${i}`} className={`wb-task ${checked ? "is-done" : ""}`}>
            <input
              type="checkbox"
              checked={checked}
              onChange={() => toggleTaskLine(currentIdx)}
            />
            <span>{renderInline(text, handleWikiClick)}</span>
          </label>
        );
        i++;
        continue;
      }

      // Headings
      if (line.startsWith("# ")) {
        elements.push(
          <h1 key={`h1-${i}`} className="wb-h1">
            {renderInline(line.slice(2), handleWikiClick)}
          </h1>
        );
        i++;
        continue;
      }
      if (line.startsWith("## ")) {
        elements.push(
          <h2 key={`h2-${i}`} className="wb-h2">
            {renderInline(line.slice(3), handleWikiClick)}
          </h2>
        );
        i++;
        continue;
      }

      // Blockquote
      if (line.startsWith("> ")) {
        elements.push(
          <blockquote key={`bq-${i}`} className="wb-quote">
            {renderInline(line.slice(2), handleWikiClick)}
          </blockquote>
        );
        i++;
        continue;
      }

      // Paragraph
      if (line.trim().length > 0) {
        elements.push(
          <p key={`p-${i}`} className="wb-p">
            {renderInline(line, handleWikiClick)}
          </p>
        );
      }
      i++;
    }

    return elements;
  };

  return (
    <div
      className="workbench-shell"
      aria-label="Interactive markdown-flow editor preview"
      tabIndex={-1}
      onKeyDown={onShellKeyDown}
    >
      {/* Window Title Bar */}
      <div className="wb-titlebar">
        <div className="wb-titlebar-left">
          <div className="wb-app-badge" title="markdown-flow menu">
            <LogoMark size={18} />
          </div>
          <div className="wb-tabs" role="tablist">
            {docs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                role="tab"
                aria-selected={doc.id === activeId}
                className={`wb-tab ${doc.id === activeId ? "is-active" : ""}`}
                onClick={() => {
                  setActiveId(doc.id);
                  setOpenNoteIdx(null);
                }}
              >
                <span className="wb-tab-dot" />
                {doc.filename}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="wb-cmd-pill"
          onClick={onOpenPalette}
          title="Open command palette"
        >
          <Search size={13} />
          <span>Search or run a command…</span>
        </button>

        <div className="wb-titlebar-right">
          <div className="wb-mode-switch" role="group" aria-label="Editor view mode">
            {(["source", "split", "visual"] as ViewMode[]).map((m, idx) => (
              <button
                key={m}
                type="button"
                className={view === m ? "is-active" : ""}
                onClick={() => setView(m)}
                title={`Switch to ${m} (${shortcut(String(idx + 1))})`}
              >
                {m[0].toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
          <div className="wb-traffic-lights" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>

      {/* Main Floating Card Grid */}
      <div className="wb-body">
        {/* Activity Rail */}
        <div className="wb-rail" role="tablist" aria-label="Sidebar panels">
          <button
            type="button"
            className={rail === "files" ? "is-active" : ""}
            onClick={() => setRail("files")}
            title="Files"
          >
            <FileText size={16} />
          </button>
          <button
            type="button"
            className={rail === "outline" ? "is-active" : ""}
            onClick={() => setRail("outline")}
            title="Outline"
          >
            <ListTree size={16} />
          </button>
          <button
            type="button"
            className={rail === "properties" ? "is-active" : ""}
            onClick={() => setRail("properties")}
            title="YAML Properties"
          >
            <SlidersHorizontal size={16} />
          </button>
          <button
            type="button"
            className={rail === "notes" ? "is-active" : ""}
            onClick={() => setRail("notes")}
            title="Inline Notes"
          >
            <MessageSquareText size={16} />
            {notes.length > 0 && <span className="wb-rail-badge">{notes.length}</span>}
          </button>
        </div>

        {/* Sidebar Card */}
        <aside className="wb-sidebar-card">
          <div className="wb-sidebar-head">
            <span>
              {rail === "files" && "Workspace"}
              {rail === "outline" && "Outline"}
              {rail === "properties" && "Properties (YAML)"}
              {rail === "notes" && "Document Notes"}
            </span>
            <span className="wb-sidebar-pill">Local</span>
          </div>

          {rail === "files" && (
            <ul className="wb-file-list">
              {docs.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    className={d.id === activeId ? "is-active" : ""}
                    onClick={() => setActiveId(d.id)}
                  >
                    <FileText size={14} />
                    <span>{d.filename}</span>
                  </button>
                </li>
              ))}
              <li className="wb-file-muted">
                <span>
                  <Lock size={12} /> .git (protected)
                </span>
              </li>
            </ul>
          )}

          {rail === "outline" && (
            <ul className="wb-outline-list">
              {headings.map((h, idx) => (
                <li key={idx} style={{ paddingLeft: `${(h.level - 1) * 12}px` }}>
                  <span>{h.text}</span>
                </li>
              ))}
            </ul>
          )}

          {rail === "properties" && (
            <div className="wb-props-list">
              {activeDoc.frontMatter.map((prop) => (
                <div key={prop.key} className="wb-prop-row">
                  <span className="wb-prop-key">{prop.key}</span>
                  <span className="wb-prop-val">{prop.value}</span>
                </div>
              ))}
            </div>
          )}

          {rail === "notes" && (
            <div className="wb-notes-panel">
              {notes.length === 0 ? (
                <p className="wb-empty">No inline comments in this file.</p>
              ) : (
                notes.map((n) => (
                  <button
                    key={n.index}
                    type="button"
                    className="wb-note-card"
                    onClick={() => {
                      setView((v) => (v === "source" ? "split" : v));
                      setOpenNoteIdx(n.index);
                    }}
                  >
                    <MessageSquareText size={13} />
                    <span>{n.text}</span>
                  </button>
                ))
              )}
            </div>
          )}

          <div className="wb-sidebar-foot">
            <span>
              <Sparkles size={12} /> Try editing the Markdown →
            </span>
          </div>
        </aside>

        {/* Editor Card */}
        <div className={`wb-editor-card is-${view}`}>
          {(view === "source" || view === "split") && (
            <div className="wb-pane wb-pane-source">
              <div className="wb-pane-label">
                <span>SOURCE · CODEMIRROR 6</span>
                <span>{activeDoc.content.split("\n").length} lines</span>
              </div>
              <textarea
                ref={sourceRef}
                className="wb-source-textarea"
                value={activeDoc.content}
                onChange={(e) => updateContent(e.target.value)}
                onScroll={() => syncScroll("source")}
                spellCheck={false}
                aria-label="Editable Markdown source"
              />
            </div>
          )}

          {(view === "visual" || view === "split") && (
            <div className="wb-pane wb-pane-visual">
              <div className="wb-pane-label">
                <span>VISUAL · MILKDOWN</span>
                <span>Synced scroll · Live round-trip</span>
              </div>
              <div
                ref={visualRef}
                className="wb-visual-canvas"
                onScroll={() => syncScroll("visual")}
              >
                {renderVisualBlocks()}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Status Footer */}
      <div className="wb-statusbar">
        <div className="wb-status-left">
          <span className="wb-status-dot" />
          <span>Autosave on · UTF-8 · Plain .md</span>
        </div>
        <div className="wb-status-right">
          {activeDoc.content !==
            (INITIAL_DOCS.find((d) => d.id === activeDoc.id)?.content ?? "") && (
            <>
              <button
                type="button"
                className="wb-reset-btn"
                onClick={() => {
                  const orig = INITIAL_DOCS.find((d) => d.id === activeDoc.id);
                  if (orig) updateContent(orig.content);
                }}
              >
                <RotateCcw size={11} /> Reset demo
              </button>
              <span>·</span>
            </>
          )}
          <span>{activeDoc.content.trim().split(/\s+/).length} words</span>
          <span>·</span>
          <a href="#download" className="wb-status-link">
            <Download size={12} /> Get desktop app
          </a>
        </div>
      </div>
    </div>
  );
}
