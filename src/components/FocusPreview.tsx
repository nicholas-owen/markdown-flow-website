import { useEffect, useState } from "react";
import { Timer, Eye, AlignCenter, Target } from "lucide-react";

const PARAGRAPHS = [
  "Good writing tools step out of the way. When you press Ctrl+Shift+Enter, panels fold away into a single column of Newsreader serif on warm paper or quiet obsidian.",
  "Typewriter scrolling keeps your active line at a steady eye height, while paragraph dimming softens every sentence except the one you are shaping right now.",
];

export default function FocusPreview() {
  const [activePara, setActivePara] = useState(2);
  const [dimEnabled, setDimEnabled] = useState(true);
  const [typewriter, setTypewriter] = useState(true);
  const [seconds, setSeconds] = useState(142);
  const [draft, setDraft] = useState(
    "Type a few words here to watch the live word-goal ring fill gently as you write..."
  );

  const goal = 50;
  const wordCount = useMemoWords(draft);
  const progress = Math.min(1, wordCount / goal);
  const circumference = 2 * Math.PI * 15;

  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  return (
    <div className="focus-preview-card">
      {/* Quiet floating Focus HUD */}
      <div className="focus-hud">
        <div className="focus-hud-left">
          <div className="focus-goal" title={`${wordCount} of ${goal} words`}>
            <svg width="36" height="36" viewBox="0 0 36 36">
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="var(--border-strong)"
                strokeWidth="2.5"
              />
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
                transform="rotate(-90 18 18)"
              />
            </svg>
            <span className="focus-goal-num">{wordCount}</span>
          </div>
          <div className="focus-meta">
            <span className="focus-meta-title">
              <Target size={12} /> Word goal: {wordCount}/{goal}
            </span>
            <span className="focus-meta-sub">
              <Timer size={12} /> {mins}:{secs} in focus
            </span>
          </div>
        </div>

        <div className="focus-hud-controls">
          <button
            type="button"
            aria-pressed={dimEnabled}
            className={`focus-pill ${dimEnabled ? "is-active" : ""}`}
            onClick={() => setDimEnabled((d) => !d)}
          >
            <Eye size={13} /> Dim paragraphs
          </button>
          <button
            type="button"
            aria-pressed={typewriter}
            className={`focus-pill ${typewriter ? "is-active" : ""}`}
            onClick={() => setTypewriter((t) => !t)}
          >
            <AlignCenter size={13} /> Typewriter
          </button>
          <span className="focus-esc">
            <kbd>Esc</kbd> to leave
          </span>
        </div>
      </div>

      {/* Editorial Column */}
      <div className={`focus-column ${typewriter ? "is-typewriter" : ""}`}>
        {PARAGRAPHS.map((text, idx) => (
          <p
            key={idx}
            className={`focus-para ${dimEnabled && activePara !== idx ? "is-dimmed" : ""}`}
            onClick={() => setActivePara(idx)}
          >
            {text}
          </p>
        ))}

        <div
          className={`focus-para focus-editable-wrap ${
            dimEnabled && activePara !== 2 ? "is-dimmed" : ""
          }`}
          onClick={() => setActivePara(2)}
        >
          <textarea
            className="focus-textarea"
            value={draft}
            onFocus={() => setActivePara(2)}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            aria-label="Try writing in Focus mode"
          />
        </div>
      </div>
    </div>
  );
}

function useMemoWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
