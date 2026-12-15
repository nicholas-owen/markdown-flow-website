import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  FileCode2,
  GitBranch,
  Keyboard,
  LayoutGrid,
  Search,
  X,
  ZoomIn,
} from "lucide-react";
import featuresRaw from "../content/features.md?raw";
import githubGuideRaw from "../content/github-guide.md?raw";
import diagramsRaw from "../content/diagrams.md?raw";
import diagramDimensions from "../content/diagram-dimensions.json";
import { APP_VERSION_LABEL } from "../version";
import { isApplePlatform } from "../platform";

export type GuideTab = "features" | "github" | "diagrams";

const GITHUB_URLS: Record<GuideTab, string> = {
  features: "https://github.com/nicholas-owen/markdown-flow/blob/main/FEATURES.md",
  github: "https://github.com/nicholas-owen/markdown-flow/blob/main/GITHUB-GUIDE.md",
  diagrams: "https://github.com/nicholas-owen/markdown-flow/blob/main/DIAGRAMS.md",
};

const GUIDE_FILE_LABELS: Record<GuideTab, string> = {
  features: "FEATURES.md",
  github: "GITHUB-GUIDE.md",
  diagrams: "DIAGRAMS.md",
};

const IMAGE_DIMS = diagramDimensions as Record<string, { width: number; height: number }>;

type KeyPlatform = "win" | "mac";

interface ListItem {
  text: string;
  children: Block[];
}

type Block =
  | { type: "h3"; id: string; text: string }
  | { type: "p"; text: string }
  | { type: "quote"; lines: string[] }
  | { type: "code"; lang: string; code: string }
  | { type: "image"; alt: string; src: string }
  | { type: "ul"; items: ListItem[] }
  | { type: "ol"; items: ListItem[] }
  | { type: "table"; headers: string[]; rows: string[][] };

interface GuideSection {
  id: string;
  title: string;
  blocks: Block[];
  subheadings: { id: string; text: string }[];
  rawText: string;
}

interface ParsedGuide {
  title: string;
  intro: string[];
  sections: GuideSection[];
  refs: Record<string, string>;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function detectPlatform(): KeyPlatform {
  return isApplePlatform() ? "mac" : "win";
}

function isShortcutToken(code: string): boolean {
  return /^(Ctrl|Cmd|Alt|Option|Shift|Esc|Control)(\+[A-Za-z0-9\\,]+)*$/i.test(code);
}

function adaptShortcut(code: string, platform: KeyPlatform): string {
  if (platform === "win") return code;
  if (/^Ctrl\+(Shift\+)?Tab$/i.test(code)) {
    return code.replace(/^Ctrl\+/i, "Control+");
  }
  return code
    .replace(/\bCtrl\b/g, "⌘")
    .replace(/\bAlt\b/g, "⌥")
    .replace(/\bShift\b/g, "⇧");
}

function toDarkSrc(src: string): string {
  const dot = src.lastIndexOf(".");
  if (dot <= 0) return src;
  const stem = src.slice(0, dot);
  if (stem.endsWith("_dark")) return src;
  return `${stem}_dark${src.slice(dot)}`;
}

function resolveAssetUrl(src: string, theme: "light" | "dark" = "light"): string {
  if (/^https?:\/\//i.test(src) || src.startsWith("data:")) return src;
  const themed = theme === "dark" ? toDarkSrc(src) : src;
  const clean = themed.replace(/^\.?\//, "");
  const base = import.meta.env.BASE_URL || "./";
  return `${base.endsWith("/") ? base : `${base}/`}${clean}`;
}

/**
 * Matches relative or full GitHub links to FEATURES.md, GITHUB-GUIDE.md, or DIAGRAMS.md
 * (with optional #section anchor) and maps them to internal guide tabs.
 */
function parseCrossGuideLink(href: string): { tab: GuideTab; anchor?: string } | null {
  const m = href.match(
    /^(?:https:\/\/github\.com\/nicholas-owen\/markdown-flow\/blob\/main\/)?(FEATURES|GITHUB-GUIDE|DIAGRAMS)\.md(?:#([^)\s]+))?$/i
  );
  if (!m) return null;
  const file = m[1].toUpperCase();
  const tab: GuideTab =
    file === "FEATURES" ? "features" : file === "GITHUB-GUIDE" ? "github" : "diagrams";
  return { tab, anchor: m[2] || undefined };
}

function parseImageLine(line: string): { alt: string; src: string } | null {
  const m = line.trim().match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
  if (!m) return null;
  return { alt: m[1], src: m[2] };
}

function blockSearchText(b: Block): string {
  switch (b.type) {
    case "h3":
    case "p":
      return b.text.toLowerCase();
    case "quote":
      return b.lines.join(" ").toLowerCase();
    case "code":
      return b.code.toLowerCase();
    case "image":
      return b.alt.toLowerCase();
    case "ul":
    case "ol":
      return b.items
        .map((it) => `${it.text} ${it.children.map(blockSearchText).join(" ")}`)
        .join(" ")
        .toLowerCase();
    case "table":
      return b.rows.map((r) => r.join(" ")).join(" ").toLowerCase();
  }
}

function parseGuideMarkdown(md: string, options?: { keepContents?: boolean }): ParsedGuide {
  const rawLines = md.replace(/\r\n/g, "\n").split("\n");
  const refs: Record<string, string> = {};
  const lines: string[] = [];

  for (const line of rawLines) {
    const rm = line.match(/^\[([^\]]+)\]:\s*(\S+)\s*$/);
    if (rm) {
      refs[rm[1].toLowerCase()] = rm[2];
    } else {
      lines.push(line);
    }
  }

  let title = "";
  const intro: string[] = [];
  const sections: GuideSection[] = [];
  let i = 0;

  while (i < lines.length && !lines[i].startsWith("## ")) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith("# ") && !title) {
      title = trimmed.slice(2).trim();
    } else if (
      trimmed &&
      !trimmed.startsWith("- [") &&
      !trimmed.startsWith("Shortcuts below")
    ) {
      intro.push(trimmed);
    }
    i++;
  }

  while (i < lines.length) {
    const line = lines[i];
    if (!line.startsWith("## ")) {
      i++;
      continue;
    }

    const secTitle = line.slice(3).trim();
    i++;

    if (!options?.keepContents && secTitle.toLowerCase() === "contents") {
      while (i < lines.length && !lines[i].startsWith("## ")) i++;
      continue;
    }

    const blocks: Block[] = [];
    const subheadings: { id: string; text: string }[] = [];

    while (i < lines.length && !lines[i].startsWith("## ")) {
      const cur = lines[i];
      const trimmed = cur.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      if (cur.startsWith("### ")) {
        const text = cur.slice(4).trim();
        const id = slugify(text);
        blocks.push({ type: "h3", id, text });
        subheadings.push({ id, text });
        i++;
        continue;
      }

      if (trimmed.startsWith("```")) {
        const lang = trimmed.slice(3).trim();
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          codeLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++;
        blocks.push({ type: "code", lang, code: codeLines.join("\n").replace(/^\n+|\n+$/g, "") });
        continue;
      }

      const img = parseImageLine(cur);
      if (img) {
        blocks.push({ type: "image", alt: img.alt, src: img.src });
        i++;
        continue;
      }

      if (trimmed.startsWith(">")) {
        const qLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith(">")) {
          const content = lines[i].trim().replace(/^>\s?/, "");
          if (content) qLines.push(content);
          i++;
        }
        blocks.push({ type: "quote", lines: qLines });
        continue;
      }

      if (trimmed.startsWith("|") && lines[i + 1]?.trim().startsWith("|")) {
        const headers = cur
          .split("|")
          .slice(1, -1)
          .map((c) => c.trim());
        i += 2;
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
        blocks.push({ type: "table", headers, rows });
        continue;
      }

      const isOl = /^\d+\.\s+/.test(cur);
      const isUl = /^-\s+/.test(cur);
      if (isOl || isUl) {
        const listType = isOl ? "ol" : "ul";
        const itemPattern = isOl ? /^\d+\.\s+(.*)$/ : /^-\s+(.*)$/;
        const items: ListItem[] = [];

        while (i < lines.length) {
          const m = lines[i].match(itemPattern);
          if (!m) break;
          const item: ListItem = { text: m[1].trim(), children: [] };
          i++;

          while (i < lines.length) {
            const next = lines[i];
            if (!next.trim()) {
              let look = i + 1;
              while (look < lines.length && !lines[look].trim()) look++;
              if (look < lines.length && /^\s{2,}/.test(lines[look])) {
                i = look;
                continue;
              }
              break;
            }
            if (!/^\s{2,}/.test(next)) break;

            const nestedTrim = next.trim();
            const nestedImg = parseImageLine(nestedTrim);
            if (nestedImg) {
              item.children.push({ type: "image", alt: nestedImg.alt, src: nestedImg.src });
              i++;
              continue;
            }
            if (nestedTrim.startsWith("```")) {
              const lang = nestedTrim.slice(3).trim();
              const indentMatch = next.match(/^(\s+)/);
              const indentLen = indentMatch ? indentMatch[1].length : 3;
              const codeLines: string[] = [];
              i++;
              while (i < lines.length && !lines[i].trim().startsWith("```")) {
                codeLines.push(lines[i].slice(Math.min(indentLen, lines[i].search(/\S|$/))));
                i++;
              }
              if (i < lines.length) i++;
              item.children.push({
                type: "code",
                lang,
                code: codeLines.join("\n").replace(/^\n+|\n+$/g, ""),
              });
              continue;
            }
            if (nestedTrim.startsWith("- ")) {
              const subItems: ListItem[] = [];
              while (i < lines.length && /^\s{2,}-\s+/.test(lines[i])) {
                subItems.push({ text: lines[i].trim().slice(2).trim(), children: [] });
                i++;
              }
              item.children.push({ type: "ul", items: subItems });
              continue;
            }

            item.children.push({ type: "p", text: nestedTrim });
            i++;
          }

          items.push(item);
          if (i < lines.length && !lines[i].trim() && lines[i + 1] && itemPattern.test(lines[i + 1])) {
            i++;
          }
        }

        blocks.push({ type: listType, items });
        continue;
      }

      const paraLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim().length > 0 &&
        !lines[i].startsWith("## ") &&
        !lines[i].startsWith("### ") &&
        !/^(-\s+|\d+\.\s+)/.test(lines[i]) &&
        !lines[i].trim().startsWith("|") &&
        !lines[i].trim().startsWith(">") &&
        !lines[i].trim().startsWith("```") &&
        !parseImageLine(lines[i])
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      if (paraLines.length > 0) {
        blocks.push({ type: "p", text: paraLines.join(" ") });
      }
    }

    const rawText = [secTitle.toLowerCase(), ...blocks.map(blockSearchText)].join(" ");
    sections.push({ id: slugify(secTitle), title: secTitle, blocks, subheadings, rawText });
  }

  return { title, intro, sections, refs };
}

function CopyableCodeBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const clean = code.replace(/^\s*\n+|\n+\s*$/g, "");
    try {
      await navigator.clipboard.writeText(clean);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore clipboard error */
    }
  };

  return (
    <div className="guide-code-wrap">
      <div className="guide-code-bar">
        <span className="guide-code-lang">{label || "Mermaid"}</span>
        <button
          type="button"
          className="btn-ghost-sm guide-copy-btn"
          onClick={handleCopy}
          aria-label={copied ? "Copied to clipboard" : "Copy diagram code"}
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
        <span className="sr-only" role="status" aria-live="polite">
          {copied ? "Copied code to clipboard" : ""}
        </span>
      </div>
      <pre className="guide-code-block">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/**
 * Splits a section's blocks into logical groups starting at each ### heading,
 * so searching in the diagram gallery keeps a diagram's heading, description,
 * picture and code block together.
 */
function filterSectionBlocksBySubheading(blocks: Block[], query: string): Block[] {
  const groups: Block[][] = [];
  let current: Block[] = [];
  for (const b of blocks) {
    if (b.type === "h3" && current.length > 0) {
      groups.push(current);
      current = [b];
    } else {
      current.push(b);
    }
  }
  if (current.length > 0) groups.push(current);

  const matched: Block[] = [];
  for (const g of groups) {
    const combined = g.map(blockSearchText).join(" ");
    if (combined.includes(query)) {
      matched.push(...g);
    }
  }
  return matched;
}

export default function FeatureGuide({
  theme,
  activeTab,
  pendingAnchor,
  onClearPendingAnchor,
  onSelectTab,
  onBackHome,
  onGoDownload,
}: {
  theme: "light" | "dark";
  activeTab: GuideTab;
  pendingAnchor?: string | null;
  onClearPendingAnchor?: () => void;
  onSelectTab: (tab: GuideTab, anchor?: string) => void;
  onBackHome: () => void;
  onGoDownload: () => void;
}) {
  const [platform, setPlatform] = useState<KeyPlatform>(() => detectPlatform());
  const [query, setQuery] = useState("");
  const [lightbox, setLightbox] = useState<{ rawSrc: string; alt: string } | null>(null);

  const parsedFeatures = useMemo(() => parseGuideMarkdown(featuresRaw), []);
  const parsedGithub = useMemo(() => parseGuideMarkdown(githubGuideRaw), []);
  const parsedDiagrams = useMemo(
    () => parseGuideMarkdown(diagramsRaw, { keepContents: true }),
    []
  );

  const current =
    activeTab === "github"
      ? parsedGithub
      : activeTab === "diagrams"
        ? parsedDiagrams
        : parsedFeatures;

  useEffect(() => {
    setQuery("");
  }, [activeTab]);

  // Scroll to a cross-guide #section anchor after switching tabs
  useEffect(() => {
    if (!pendingAnchor) return;
    const targetId = `guide-${slugify(pendingAnchor)}`;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
      onClearPendingAnchor?.();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeTab, pendingAnchor, onClearPendingAnchor]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  const trimmedQuery = query.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    if (!trimmedQuery) return current.sections;
    return current.sections
      .map((sec) => {
        if (sec.title.toLowerCase().includes(trimmedQuery)) return sec;

        if (activeTab === "diagrams" && sec.subheadings.length > 0) {
          const matchedBlocks = filterSectionBlocksBySubheading(sec.blocks, trimmedQuery);
          if (matchedBlocks.length === 0) return null;
          return { ...sec, blocks: matchedBlocks };
        }

        const matchingBlocks: Block[] = [];
        for (const b of sec.blocks) {
          if (b.type === "table") {
            const rows = b.rows.filter((r) =>
              r.join(" ").toLowerCase().includes(trimmedQuery)
            );
            if (rows.length > 0) matchingBlocks.push({ ...b, rows });
          } else if (b.type === "ul" || b.type === "ol") {
            const items = b.items.filter((it) =>
              `${it.text} ${it.children.map(blockSearchText).join(" ")}`
                .toLowerCase()
                .includes(trimmedQuery)
            );
            if (items.length > 0) matchingBlocks.push({ type: b.type, items });
          } else if (blockSearchText(b).includes(trimmedQuery)) {
            matchingBlocks.push(b);
          }
        }

        if (matchingBlocks.length === 0) return null;
        return { ...sec, blocks: matchingBlocks };
      })
      .filter((s): s is GuideSection => s !== null);
  }, [current.sections, trimmedQuery, activeTab]);

  const scrollToHeading = (slug: string) => {
    const id = `guide-${slugify(slug)}`;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const renderInline = (text: string): React.ReactNode[] => {
    const nodes: React.ReactNode[] = [];
    const pattern =
      /(!\[[^\]]*\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\)|\[[^\]]+\]\[[^\]]+\]|` ```[^`]* `|`[^`]+`)/g;
    let last = 0;
    let m: RegExpExecArray | null;
    let key = 0;

    while ((m = pattern.exec(text)) !== null) {
      if (m.index > last) {
        nodes.push(text.slice(last, m.index));
      }
      const token = m[0];

      if (token.startsWith("![")) {
        const im = token.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
        if (im) {
          const [, alt, rawSrc] = im;
          const src = resolveAssetUrl(rawSrc, theme);
          const fallbackSrc = resolveAssetUrl(rawSrc, "light");
          const isPill = /pill-[a-z-]+\.png$/i.test(rawSrc);
          nodes.push(
            <img
              key={key++}
              src={src}
              alt={alt}
              className={isPill ? "guide-inline-pill-img" : "guide-inline-img"}
              loading="lazy"
              onError={(e) => {
                if (e.currentTarget.src !== fallbackSrc) {
                  e.currentTarget.src = fallbackSrc;
                }
              }}
            />
          );
        }
      } else if (token.startsWith("**")) {
        nodes.push(<strong key={key++}>{renderInline(token.slice(2, -2))}</strong>);
      } else if (token.startsWith("*")) {
        nodes.push(<em key={key++}>{renderInline(token.slice(1, -1))}</em>);
      } else if (token.startsWith("[")) {
        const direct = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        const refMatch = token.match(/^\[([^\]]+)\]\[([^\]]+)\]$/);
        const label = direct ? direct[1] : refMatch ? refMatch[1] : token;
        const href = direct
          ? direct[2]
          : refMatch
            ? current.refs[refMatch[2].toLowerCase()] || ""
            : "";

        const crossGuide = parseCrossGuideLink(href);
        if (crossGuide) {
          nodes.push(
            <button
              key={key++}
              type="button"
              className="guide-inline-link"
              onClick={() => onSelectTab(crossGuide.tab, crossGuide.anchor)}
            >
              {label}
            </button>
          );
        } else if (href === "README.md" || href.startsWith("README.md#")) {
          nodes.push(
            <button
              key={key++}
              type="button"
              className="guide-inline-link"
              onClick={onGoDownload}
            >
              {label === "README" ? "Download & Install" : label}
            </button>
          );
        } else if (href.startsWith("#")) {
          const slug = href.slice(1);
          nodes.push(
            <a
              key={key++}
              href={`#guide-${slugify(slug)}`}
              className="guide-inline-link"
              onClick={(e) => {
                e.preventDefault();
                scrollToHeading(slug);
              }}
            >
              {label}
            </a>
          );
        } else if (href) {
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
        } else {
          nodes.push(label);
        }
      } else if (token.startsWith("`")) {
        const code = token.slice(1, -1).trim();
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
  };

  const renderBlock = (block: Block, idx: number): React.ReactNode => {
    switch (block.type) {
      case "h3":
        return (
          <h3 key={idx} id={`guide-${block.id}`}>
            {block.text}
          </h3>
        );
      case "p":
        return <p key={idx}>{renderInline(block.text)}</p>;
      case "quote":
        return (
          <blockquote key={idx} className="guide-quote">
            {block.lines.map((l, qi) => (
              <p key={qi}>{renderInline(l)}</p>
            ))}
          </blockquote>
        );
      case "code":
        return (
          <CopyableCodeBlock
            key={idx}
            code={block.code}
            label={block.lang || (activeTab === "diagrams" ? "Mermaid" : "Code")}
          />
        );
      case "image": {
        const src = resolveAssetUrl(block.src, theme);
        const fallbackSrc = resolveAssetUrl(block.src, "light");
        const dims = IMAGE_DIMS[block.src];

        // Diagram gallery pictures already include the app's rounded card: no extra border, max 760 CSS px.
        if (activeTab === "diagrams") {
          return (
            <figure key={idx} className="guide-diagram-figure">
              <img
                src={src}
                alt={block.alt}
                width={dims?.width}
                height={dims?.height}
                loading="lazy"
                className="guide-diagram-img"
                onError={(e) => {
                  if (e.currentTarget.src !== fallbackSrc) {
                    e.currentTarget.src = fallbackSrc;
                  }
                }}
              />
            </figure>
          );
        }

        return (
          <figure key={idx} className="guide-figure">
            <button
              type="button"
              className="guide-figure-btn"
              onClick={() => setLightbox({ rawSrc: block.src, alt: block.alt })}
              title="Click to zoom image"
            >
              <img
                src={src}
                alt={block.alt}
                width={dims?.width}
                height={dims?.height}
                loading="lazy"
                onError={(e) => {
                  if (e.currentTarget.src !== fallbackSrc) {
                    e.currentTarget.src = fallbackSrc;
                  }
                }}
              />
              <span className="guide-figure-zoom">
                <ZoomIn size={13} /> Zoom
              </span>
            </button>
          </figure>
        );
      }
      case "ul":
        return (
          <ul key={idx} className="guide-ul">
            {block.items.map((item, liIdx) => (
              <li key={liIdx}>
                <div>{renderInline(item.text)}</div>
                {item.children.map((ch, ci) => renderBlock(ch, ci))}
              </li>
            ))}
          </ul>
        );
      case "ol":
        return (
          <ol key={idx} className="guide-ol">
            {block.items.map((item, liIdx) => (
              <li key={liIdx}>
                <div>{renderInline(item.text)}</div>
                {item.children.map((ch, ci) => renderBlock(ch, ci))}
              </li>
            ))}
          </ol>
        );
      case "table":
        return (
          <div key={idx} className="guide-table-wrap">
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
                      <td key={ci}>{renderInline(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
    }
  };

  // Sidebar TOC sections (exclude the inline "Contents" card in the diagrams tab so the TOC lists the 4 groups)
  const tocSections = current.sections.filter((s) => s.title.toLowerCase() !== "contents");

  return (
    <div className="guide-page">
      {/* Top Guide Hero & Crisp 3-Guide Selector */}
      <div className="guide-header-card">
        <div className="guide-top-row">
          <button type="button" className="btn-ghost-sm" onClick={onBackHome}>
            <ArrowLeft size={14} /> Back to overview
          </button>

          <div className="guide-source-actions">
            <span className="guide-sync-pill">
              <FileCode2 size={13} /> Synced from {GUIDE_FILE_LABELS[activeTab]}
            </span>
            <a
              href={GITHUB_URLS[activeTab]}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost-sm"
            >
              View raw on GitHub <ArrowUpRight size={13} />
            </a>
          </div>
        </div>

        {/* Crisp Three-Guide Selector */}
        <div className="guide-selector" role="tablist" aria-label="Choose a guide">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "features"}
            className={`guide-selector-card ${activeTab === "features" ? "is-active" : ""}`}
            onClick={() => onSelectTab("features")}
          >
            <span className="guide-selector-icon">
              <BookOpen size={18} />
            </span>
            <div className="guide-selector-copy">
              <div className="guide-selector-head">
                <strong>Feature guide</strong>
                <span className="guide-selector-badge">{APP_VERSION_LABEL}</span>
              </div>
              <span>Every view, diagram type, shortcut, export &amp; privacy setting</span>
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "github"}
            className={`guide-selector-card ${activeTab === "github" ? "is-active" : ""}`}
            onClick={() => onSelectTab("github")}
          >
            <span className="guide-selector-icon">
              <GitBranch size={18} />
            </span>
            <div className="guide-selector-copy">
              <div className="guide-selector-head">
                <strong>GitHub team guide</strong>
                <span className="guide-selector-badge">Illustrated</span>
              </div>
              <span>Step-by-step setup &amp; collaboration—no Git knowledge needed</span>
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "diagrams"}
            className={`guide-selector-card ${activeTab === "diagrams" ? "is-active" : ""}`}
            onClick={() => onSelectTab("diagrams")}
          >
            <span className="guide-selector-icon">
              <LayoutGrid size={18} />
            </span>
            <div className="guide-selector-copy">
              <div className="guide-selector-head">
                <strong>Diagram gallery</strong>
                <span className="guide-selector-badge">26 examples</span>
              </div>
              <span>An example of all 26 diagram types, with the code to copy</span>
            </div>
          </button>
        </div>

        <div className="guide-title-row">
          <div>
            <h1>
              {activeTab === "diagrams"
                ? current.title || "Diagram gallery"
                : activeTab === "github"
                  ? current.title || "Working together on GitHub"
                  : "Everything in markdown-flow."}
            </h1>
            {current.intro.map((para, idx) => (
              <p key={idx} className="guide-intro">
                {renderInline(para)}
              </p>
            ))}
          </div>
        </div>

        {/* Search & Platform Shortcut Bar */}
        <div className="guide-controls-bar">
          <div className="guide-search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder={
                activeTab === "diagrams"
                  ? "Filter the 26 diagram examples (e.g. flowchart, sequence, gantt, sankey, venn)…"
                  : activeTab === "github"
                    ? "Filter GitHub guide (e.g. proposal, review, conflict, ruleset, pill)…"
                    : "Filter features, shortcuts, or any of the 26 Mermaid diagram types (e.g. kanban, gantt, pdf)…"
              }
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Filter guide"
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
              {tocSections.map((sec) => {
                const matchedSec = filteredSections.find((f) => f.id === sec.id);
                const isVisible = Boolean(matchedSec);
                return (
                  <li key={sec.id} className={!isVisible ? "is-muted" : ""}>
                    <a
                      href={`#guide-${sec.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToHeading(sec.id);
                      }}
                    >
                      {sec.title}
                    </a>
                    {activeTab === "diagrams" && sec.subheadings.length > 0 && (
                      <ul className="guide-toc-sub">
                        {sec.subheadings.map((sub) => {
                          const subVisible =
                            !trimmedQuery ||
                            Boolean(
                              matchedSec?.blocks.some(
                                (b) => b.type === "h3" && b.id === sub.id
                              )
                            );
                          return (
                            <li key={sub.id} className={!subVisible ? "is-muted" : ""}>
                              <a
                                href={`#guide-${sub.id}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  scrollToHeading(sub.id);
                                }}
                              >
                                {sub.text}
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    )}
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
                No sections matched <strong>&ldquo;{query}&rdquo;</strong>.
              </p>
              <button type="button" className="btn-ghost-sm" onClick={() => setQuery("")}>
                Clear filter
              </button>
            </div>
          ) : (
            filteredSections.map((sec) => (
              <article key={sec.id} id={`guide-${sec.id}`} className="guide-section-card">
                <h2>{sec.title}</h2>
                {sec.blocks.map((block, bIdx) => renderBlock(block, bIdx))}
              </article>
            ))
          )}
        </div>
      </div>

      {/* Click-to-Zoom Lightbox for GitHub Guide Screenshots */}
      {lightbox && (
        <div
          className="guide-lightbox-scrim"
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed guide screenshot"
          onClick={() => setLightbox(null)}
        >
          <div className="guide-lightbox-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="guide-lightbox-close"
              onClick={() => setLightbox(null)}
              aria-label="Close zoomed image"
            >
              <X size={18} />
            </button>
            <img
              src={resolveAssetUrl(lightbox.rawSrc, theme)}
              alt={lightbox.alt}
              onError={(e) => {
                const fallback = resolveAssetUrl(lightbox.rawSrc, "light");
                if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
              }}
            />
            {lightbox.alt && <p className="guide-lightbox-caption">{lightbox.alt}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
