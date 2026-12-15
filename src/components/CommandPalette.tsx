import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Sun,
  Moon,
  Sparkles,
  Download,
  Github,
  BookOpen,
  GitBranch,
  Shield,
  Feather,
  LayoutGrid,
} from "lucide-react";
import type { BgFxMode } from "./BackgroundCanvas";
import type { GuideTab } from "./FeatureGuide";

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  icon: React.ReactNode;
  run: () => void;
}

export default function CommandPalette({
  open,
  onClose,
  theme,
  onToggleTheme,
  fxMode,
  onChangeFx,
  onOpenGuide,
  onNavigateSection,
}: {
  open: boolean;
  onClose: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  fxMode: BgFxMode;
  onChangeFx: (mode: BgFxMode) => void;
  onOpenGuide: (tab?: GuideTab) => void;
  onNavigateSection: (sectionId?: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const jump = (id: string) => {
    onClose();
    onNavigateSection(id);
  };

  const items: PaletteItem[] = useMemo(
    () => [
      {
        id: "nav-workbench",
        group: "Sections",
        label: "# Interactive Workbench (Source / Split / Visual)",
        icon: <BookOpen size={15} />,
        run: () => jump("workbench"),
      },
      {
        id: "nav-diagrams",
        group: "Sections",
        label: "# Visual Mermaid Diagram Editor",
        icon: <GitBranch size={15} />,
        run: () => jump("diagrams"),
      },
      {
        id: "nav-focus",
        group: "Sections",
        label: "# Focus Mode & Quiet Writing",
        icon: <Feather size={15} />,
        run: () => jump("focus"),
      },
      {
        id: "nav-descent",
        group: "Sections",
        label: "# The Descent — Peel Open the App (0m → 500m)",
        icon: <Sparkles size={15} />,
        run: () => jump("descent"),
      },
      {
        id: "nav-privacy",
        group: "Sections",
        label: "# Local-First Privacy & Architecture",
        icon: <Shield size={15} />,
        run: () => jump("privacy"),
      },
      {
        id: "nav-guide",
        group: "Documentation",
        label: "Open Feature Guide (FEATURES.md)",
        icon: <BookOpen size={15} />,
        run: () => {
          onClose();
          onOpenGuide("features");
        },
      },
      {
        id: "nav-github-guide",
        group: "Documentation",
        label: "Open GitHub team guide (GITHUB-GUIDE.md)",
        icon: <GitBranch size={15} />,
        run: () => {
          onClose();
          onOpenGuide("github");
        },
      },
      {
        id: "nav-diagram-gallery",
        group: "Documentation",
        label: "Open Diagram gallery (DIAGRAMS.md)",
        icon: <LayoutGrid size={15} />,
        run: () => {
          onClose();
          onOpenGuide("diagrams");
        },
      },
      {
        id: "nav-download",
        group: "Downloads",
        label: "Download for Windows, macOS & Linux",
        icon: <Download size={15} />,
        run: () => jump("download"),
      },
      {
        id: "ext-github",
        group: "Links",
        label: "Open nicholas-owen/markdown-flow on GitHub",
        icon: <Github size={15} />,
        run: () => {
          window.open("https://github.com/nicholas-owen/markdown-flow", "_blank", "noopener,noreferrer");
          onClose();
        },
      },
      {
        id: "theme",
        group: "Appearance",
        label: theme === "light" ? "Switch to Dark theme (Obsidian)" : "Switch to Light theme (Sumi Paper)",
        icon: theme === "light" ? <Moon size={15} /> : <Sun size={15} />,
        run: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: "fx-sumi",
        group: "Appearance",
        label: `Background: Sumi-e ink 流 ${fxMode === "sumi" ? "(active)" : ""}`,
        icon: <Sparkles size={15} />,
        run: () => {
          onChangeFx("sumi");
          onClose();
        },
      },
      {
        id: "fx-dots",
        group: "Appearance",
        label: `Background: Drifting Dots ${fxMode === "dots" ? "(active)" : ""}`,
        icon: <Sparkles size={15} />,
        run: () => {
          onChangeFx("dots");
          onClose();
        },
      },
      {
        id: "fx-off",
        group: "Appearance",
        label: `Background: Off ${fxMode === "off" ? "(active)" : ""}`,
        icon: <Sparkles size={15} />,
        run: () => {
          onChangeFx("off");
          onClose();
        },
      },
    ],
    [theme, fxMode, onToggleTheme, onChangeFx, onClose, onOpenGuide, onNavigateSection]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelected(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "Tab") {
        // Keep focus in the palette; the list is driven by the arrow keys
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelected((s) => (filtered.length ? (s + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelected((s) => (filtered.length ? (s - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === "Enter" && filtered[selected]) {
        e.preventDefault();
        filtered[selected].run();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, selected, onClose]);

  if (!open) return null;

  return (
    <div className="palette-scrim" onClick={onClose}>
      <div
        className="palette-card"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="palette-input-row">
          <Search size={16} />
          <input
            ref={inputRef}
            type="text"
            placeholder="Run a command or jump to #section…"
            aria-label="Search commands"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(0);
            }}
          />
          <kbd>Esc</kbd>
        </div>

        <ul className="palette-list">
          {filtered.length === 0 ? (
            <li className="palette-empty">No matching commands</li>
          ) : (
            filtered.map((item, idx) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={idx === selected ? "is-selected" : ""}
                  onMouseEnter={() => setSelected(idx)}
                  onClick={item.run}
                >
                  <span className="palette-icon">{item.icon}</span>
                  <span className="palette-label">{item.label}</span>
                  <span className="palette-group">{item.group}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
