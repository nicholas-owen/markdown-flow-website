import { useState } from "react";
import {
  ShieldCheck,
  ImageOff,
  ExternalLink,
  HardDrive,
  Github,
  FileOutput,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

export default function PrivacyShowcase({
  onOpenGithubGuide,
}: {
  onOpenGithubGuide: () => void;
}) {
  const [imageAllowed, setImageAllowed] = useState(false);
  const [linkPrompt, setLinkPrompt] = useState(false);

  return (
    <div className="privacy-grid">
      {/* Interactive Demo 1: Web Image Shield */}
      <div className="privacy-card privacy-card-wide">
        <div className="privacy-card-head">
          <span className="privacy-icon">
            <ImageOff size={18} />
          </span>
          <div>
            <h3>Web images wait for your say-so</h3>
            <p>
              Opening a note never phones home. Local pictures beside your note appear immediately;
              remote images show a quiet host placeholder until you allow that domain for the
              session.
            </p>
          </div>
        </div>

        <div className="privacy-demo-box">
          {!imageAllowed ? (
            <div className="web-img-placeholder">
              <div className="web-img-meta">
                <span className="web-img-badge">Blocked by default</span>
                <code>images.unsplash.com/photo-editorial.jpg</code>
              </div>
              <button
                type="button"
                className="btn-accent-sm"
                onClick={() => setImageAllowed(true)}
              >
                Show images from images.unsplash.com
              </button>
            </div>
          ) : (
            <div className="web-img-loaded">
              <div className="web-img-artwork" aria-hidden="true">
                <span>流</span>
              </div>
              <div className="web-img-loaded-bar">
                <span>
                  <CheckCircle2 size={14} /> Allowed for this session only (never fetches LAN or
                  network shares)
                </span>
                <button
                  type="button"
                  className="btn-ghost-sm"
                  onClick={() => setImageAllowed(false)}
                >
                  Block again
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Demo 2: Guarded Links */}
      <div className="privacy-card">
        <div className="privacy-card-head">
          <span className="privacy-icon">
            <ExternalLink size={18} />
          </span>
          <div>
            <h3>No accidental link clicks</h3>
            <p>
              A plain click edits text. <code>Ctrl+click</code> shows the real URL first before
              handing off to your browser.
            </p>
          </div>
        </div>
        <div className="privacy-demo-box">
          <button
            type="button"
            className="link-guard-demo"
            onClick={() => setLinkPrompt((v) => !v)}
          >
            <span>Ctrl+click preview:</span>
            <strong>https://github.com/nicholas-owen/markdown-flow</strong>
          </button>
          {linkPrompt && (
            <div className="link-guard-toast">
              <span>Open external website in your browser?</span>
              <code>github.com</code>
            </div>
          )}
        </div>
      </div>

      {/* Atomic Saves */}
      <div className="privacy-card">
        <div className="privacy-card-head">
          <span className="privacy-icon">
            <HardDrive size={18} />
          </span>
          <div>
            <h3>Atomic saves &amp; crash recovery</h3>
            <p>
              Every save writes the complete file before replacing the old one—a crash or full disk
              never leaves half a note. External edits trigger a clean disk-vs-yours diff choice.
            </p>
          </div>
        </div>
      </div>

      {/* Self-contained Exports */}
      <div className="privacy-card">
        <div className="privacy-card-head">
          <span className="privacy-icon">
            <FileOutput size={18} />
          </span>
          <div>
            <h3>Offline HTML, PDF &amp; SVG export</h3>
            <p>
              Exports embed images inline, render Mermaid diagrams and KaTeX maths, leave out
              inline notes and front matter, and add a crisp page footer with filename and timestamp.
            </p>
          </div>
        </div>
      </div>

      {/* GitHub repos and proposals */}
      <div className="privacy-card">
        <div className="privacy-card-head">
          <span className="privacy-icon">
            <Github size={18} />
          </span>
          <div>
            <h3>Work on GitHub repos—only when you choose</h3>
            <p>
              Completely optional and strictly scoped to the repositories you install the app on.
              Sign in via GitHub Device Login (token stored in your OS keychain). Saving never
              changes the main version: your edits go to a proposal on your own branch until you
              send it for review, and you can save a local copy to disk anytime.
            </p>
            <button
              type="button"
              className="privacy-card-link"
              onClick={onOpenGithubGuide}
            >
              Read the illustrated GitHub Team Guide <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Zero Telemetry */}
      <div className="privacy-card privacy-card-full">
        <div className="privacy-card-head">
          <span className="privacy-icon">
            <ShieldCheck size={18} />
          </span>
          <div>
            <h3>Zero telemetry, signed updates</h3>
            <p>
              The app loads nothing from the web on its own. It contacts GitHub only to check for
              updates (which you can turn off) and when you sign in to open a repository; web
              pictures load only after you click Show. Updates are cryptographically verified with
              Tauri&apos;s signing key before installing, and every installer ships with SHA256SUMS
              and GitHub build provenance attestations.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
