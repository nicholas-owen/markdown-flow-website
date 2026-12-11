import { useMemo, useState } from "react";
import { Download, Terminal, Copy, Check, ShieldAlert, ChevronDown } from "lucide-react";
import { APP_VERSION_LABEL } from "../version";

type OS = "windows" | "macos" | "linux";

function detectOS(): OS {
  if (typeof navigator === "undefined") return "windows";
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("mac")) return "macos";
  if (ua.includes("linux")) return "linux";
  return "windows";
}

const RELEASE_URL = "https://github.com/nicholas-owen/markdown-flow/releases/latest";

const PLATFORMS: Record<
  OS,
  {
    name: string;
    subtitle: string;
    artifacts: { label: string; detail: string }[];
    firstRunTitle: string;
    firstRunBody: string;
  }
> = {
  windows: {
    name: "Windows",
    subtitle: "Windows 10 & 11 (x64)",
    artifacts: [
      { label: ".msi Installer", detail: "Standard Windows Installer package" },
      { label: "-setup.exe", detail: "NSIS quick setup executable" },
    ],
    firstRunTitle: "Windows SmartScreen",
    firstRunBody:
      'Because installers are unsigned open-source builds, SmartScreen may say "Windows protected your PC". Click More info → Run anyway.',
  },
  macos: {
    name: "macOS",
    subtitle: "Universal (Apple Silicon & Intel)",
    artifacts: [{ label: ".dmg Disk Image", detail: "Drag to Applications · arm64 & x64" }],
    firstRunTitle: "macOS Gatekeeper",
    firstRunBody:
      "Control-click (right-click) markdown-flow and choose Open, then Open again—or approve it in System Settings → Privacy & Security → Open Anyway.",
  },
  linux: {
    name: "Linux",
    subtitle: "Intel/AMD (x64) & ARM64 (aarch64)",
    artifacts: [
      { label: ".AppImage", detail: "Portable with built-in auto-updates" },
      { label: ".deb / .rpm", detail: "Debian, Ubuntu, Fedora & RHEL packages" },
    ],
    firstRunTitle: "Linux AppImage & Packages",
    firstRunBody:
      "Make the AppImage executable (chmod +x markdown-flow*.AppImage) and run it, or install the .deb / .rpm with your distribution's package manager.",
  },
};

export default function DownloadHub() {
  const detected = useMemo(() => detectOS(), []);
  const [selectedOS, setSelectedOS] = useState<OS>(detected);
  const [copied, setCopied] = useState(false);
  const [showFirstRun, setShowFirstRun] = useState(false);

  const verifyCmd = "gh attestation verify <installer-file> --repo nicholas-owen/markdown-flow";
  const current = PLATFORMS[selectedOS];

  const copyVerify = async () => {
    try {
      await navigator.clipboard.writeText(verifyCmd);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="download-hub">
      <div className="download-tabs" role="tablist" aria-label="Choose operating system">
        {(["windows", "macos", "linux"] as OS[]).map((os) => (
          <button
            key={os}
            type="button"
            role="tab"
            aria-selected={selectedOS === os}
            className={`download-tab ${selectedOS === os ? "is-active" : ""}`}
            onClick={() => setSelectedOS(os)}
          >
            <span>{PLATFORMS[os].name}</span>
            {os === detected && <span className="os-detected-pill">Detected</span>}
          </button>
        ))}
      </div>

      <div className="download-panel">
        <div className="download-main">
          <div>
            <span className="download-version-tag">
              {APP_VERSION_LABEL} · Free &amp; Open Source (AGPL-3.0)
            </span>
            <h3>markdown-flow for {current.name}</h3>
            <p className="download-sub">{current.subtitle}</p>
          </div>

          <a
            href={RELEASE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary-lg"
          >
            <Download size={18} />
            <span>Download Latest Release</span>
          </a>
        </div>

        <div className="download-artifacts">
          {current.artifacts.map((art) => (
            <a
              key={art.label}
              href={RELEASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="artifact-pill"
            >
              <strong>{art.label}</strong>
              <span>{art.detail}</span>
            </a>
          ))}
        </div>

        {/* Provenance & Verification */}
        <div className="verify-box">
          <div className="verify-head">
            <span>
              <Terminal size={14} /> Verify GitHub Build Provenance &amp; SHA256SUMS
            </span>
            <button type="button" className="btn-ghost-sm" onClick={copyVerify}>
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <code className="verify-cmd">{verifyCmd}</code>
        </div>

        {/* Transparent First-Run Disclosure */}
        <div className="firstrun-accordion">
          <button
            type="button"
            className="firstrun-trigger"
            aria-expanded={showFirstRun}
            onClick={() => setShowFirstRun((v) => !v)}
          >
            <span>
              <ShieldAlert size={15} /> First run note: installers are unsigned ({current.firstRunTitle})
            </span>
            <ChevronDown size={16} className={showFirstRun ? "is-rotated" : ""} />
          </button>
          {showFirstRun && (
            <div className="firstrun-body">
              <p>{current.firstRunBody}</p>
              <p className="firstrun-note">
                markdown-flow is independently maintained and does not pay for commercial
                code-signing certificates. Every official release ships with{" "}
                <code>SHA256SUMS</code> and signed GitHub Actions build attestations, and the full
                Rust + React source is open to inspect or build yourself.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
