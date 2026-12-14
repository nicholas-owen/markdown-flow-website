import { useMemo, useState } from "react";
import {
  Download,
  Terminal,
  Copy,
  Check,
  ShieldAlert,
  ChevronDown,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import { APP_VERSION_LABEL } from "../version";
import releaseAssets from "../content/release-assets.json";

type OS = "windows" | "macos" | "linux";

interface AssetEntry {
  name: string;
  url: string;
  size: string;
}

interface ArtifactOption {
  label: string;
  detail: string;
  asset: AssetEntry | null;
  recommended?: boolean;
}

interface InstallStep {
  title: string;
  detail: string;
  code?: string;
}

function detectOS(): OS {
  if (typeof navigator === "undefined") return "windows";
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("mac")) return "macos";
  if (ua.includes("linux")) return "linux";
  return "windows";
}

const FALLBACK_RELEASE_URL =
  releaseAssets.releaseUrl ||
  "https://github.com/nicholas-owen/markdown-flow/releases/latest";

const PLATFORMS: Record<
  OS,
  {
    name: string;
    subtitle: string;
    primary: ArtifactOption;
    artifacts: ArtifactOption[];
    firstRunTitle: string;
    steps: InstallStep[];
  }
> = {
  windows: {
    name: "Windows",
    subtitle: "Windows 10 & 11 (x64)",
    primary: {
      label: ".msi Installer",
      detail: "Recommended · Standard Windows Installer",
      asset: releaseAssets.windows.msi,
      recommended: true,
    },
    artifacts: [
      {
        label: ".msi Installer",
        detail: "Standard Windows Installer package",
        asset: releaseAssets.windows.msi,
        recommended: true,
      },
      {
        label: "-setup.exe",
        detail: "NSIS quick setup executable",
        asset: releaseAssets.windows.exe,
      },
    ],
    firstRunTitle: "Windows SmartScreen",
    steps: [
      {
        title: "Run the installer",
        detail: "Open the downloaded .msi (or -setup.exe) file from your browser downloads.",
      },
      {
        title: "Approve SmartScreen on first launch",
        detail:
          'Because installers are unsigned open-source builds, Windows may show "Windows protected your PC". Click More info → Run anyway.',
      },
      {
        title: "Automatic signed updates",
        detail:
          "After installing once, markdown-flow checks for new releases and verifies signed updates automatically.",
      },
    ],
  },
  macos: {
    name: "macOS",
    subtitle: "Universal (Apple Silicon & Intel)",
    primary: {
      label: ".dmg Disk Image",
      detail: "Universal · Apple Silicon & Intel",
      asset: releaseAssets.macos.dmg,
      recommended: true,
    },
    artifacts: [
      {
        label: ".dmg Disk Image",
        detail: "Drag to Applications · arm64 & x64",
        asset: releaseAssets.macos.dmg,
        recommended: true,
      },
    ],
    firstRunTitle: "macOS Gatekeeper",
    steps: [
      {
        title: "Move to Applications & open once",
        detail:
          "Open the downloaded .dmg, drag markdown-flow into Applications, and double-click it. macOS will say it cannot verify the app—click Done.",
      },
      {
        title: "Approve in System Settings → Privacy & Security",
        detail:
          'Open System Settings → Privacy & Security, scroll down to the Security section, and click "Open Anyway" next to markdown-flow (confirm with your Mac password or Touch ID).',
      },
      {
        title: "Launch normally from then on",
        detail:
          "macOS remembers your choice after the first launch, and future in-app updates are cryptographically verified automatically.",
      },
    ],
  },
  linux: {
    name: "Linux",
    subtitle: "Intel/AMD (x64) & ARM64 (aarch64)",
    primary: {
      label: ".AppImage (x64)",
      detail: "Portable with built-in auto-updates",
      asset: releaseAssets.linux.appImageX64,
      recommended: true,
    },
    artifacts: [
      {
        label: ".AppImage (x64)",
        detail: "Intel/AMD · built-in auto-updates",
        asset: releaseAssets.linux.appImageX64,
        recommended: true,
      },
      {
        label: ".deb (amd64)",
        detail: "Debian & Ubuntu (Intel/AMD)",
        asset: releaseAssets.linux.debX64,
      },
      {
        label: ".rpm (x86_64)",
        detail: "Fedora & RHEL (Intel/AMD)",
        asset: releaseAssets.linux.rpmX64,
      },
      {
        label: ".AppImage (ARM64)",
        detail: "aarch64 · built-in auto-updates",
        asset: releaseAssets.linux.appImageArm,
      },
      {
        label: ".deb (arm64)",
        detail: "Debian & Ubuntu (ARM64)",
        asset: releaseAssets.linux.debArm,
      },
      {
        label: ".rpm (aarch64)",
        detail: "Fedora & RHEL (ARM64)",
        asset: releaseAssets.linux.rpmArm,
      },
    ],
    firstRunTitle: "Linux AppImage & Packages",
    steps: [
      {
        title: "AppImage (portable + auto-updating)",
        detail: "Mark the downloaded AppImage executable and run it directly:",
        code: "chmod +x markdown-flow*.AppImage && ./markdown-flow*.AppImage",
      },
      {
        title: "Or install the .deb / .rpm package",
        detail: "Use your distribution's package manager (apt or dnf):",
        code: "sudo apt install ./markdown-flow_*.deb",
      },
      {
        title: "Ready to write",
        detail:
          "AppImage updates itself in-app; .deb and .rpm packages update by installing the newer release package.",
      },
    ],
  },
};

export default function DownloadHub() {
  const detected = useMemo(() => detectOS(), []);
  const [selectedOS, setSelectedOS] = useState<OS>(detected);
  const [copied, setCopied] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [startedFile, setStartedFile] = useState<string | null>(null);

  const current = PLATFORMS[selectedOS];
  const primaryAsset = current.primary.asset;
  const verifyTarget = startedFile || primaryAsset?.name || "<installer-file>";
  const verifyCmd = `gh attestation verify ${verifyTarget} --repo nicholas-owen/markdown-flow`;

  const handleDirectDownload = (asset: AssetEntry | null) => {
    if (asset?.name) {
      setStartedFile(asset.name);
    }
    setShowInstallGuide(true);
  };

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
            onClick={() => {
              setSelectedOS(os);
              setStartedFile(null);
            }}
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
            href={primaryAsset?.url || FALLBACK_RELEASE_URL}
            download={primaryAsset ? primaryAsset.name : undefined}
            target={primaryAsset ? undefined : "_blank"}
            rel={primaryAsset ? undefined : "noopener noreferrer"}
            className="btn-primary-lg"
            onClick={() => handleDirectDownload(primaryAsset)}
          >
            <Download size={18} />
            <span>
              Download for {current.name}
              {primaryAsset?.size ? ` (${primaryAsset.size})` : ""}
            </span>
          </a>
        </div>

        {/* Post-click Downloading Banner */}
        {startedFile && (
          <div className="download-started-banner" role="status">
            <CheckCircle2 size={16} />
            <span>
              Downloading <code>{startedFile}</code> — follow the 3 quick steps below while it
              finishes.
            </span>
          </div>
        )}

        {/* Direct Installer Options */}
        <div className="download-artifacts">
          {current.artifacts.map((art) => {
            const direct = Boolean(art.asset?.url);
            return (
              <a
                key={art.label}
                href={art.asset?.url || FALLBACK_RELEASE_URL}
                download={direct ? art.asset?.name : undefined}
                target={direct ? undefined : "_blank"}
                rel={direct ? undefined : "noopener noreferrer"}
                className={`artifact-pill ${art.recommended ? "is-recommended" : ""}`}
                onClick={() => handleDirectDownload(art.asset)}
              >
                <div className="artifact-pill-top">
                  <strong>{art.label}</strong>
                  {art.asset?.size && <span className="artifact-size">{art.asset.size}</span>}
                </div>
                <span>{art.detail}</span>
                {art.asset?.name && <code className="artifact-filename">{art.asset.name}</code>}
              </a>
            );
          })}
        </div>

        {/* OS-Specific 3-Step Install Guide (auto-opens on download click) */}
        <div className="firstrun-accordion">
          <button
            type="button"
            className="firstrun-trigger"
            aria-expanded={showInstallGuide}
            onClick={() => setShowInstallGuide((v) => !v)}
          >
            <span>
              <ShieldAlert size={15} /> How to install on {current.name} ({current.firstRunTitle})
            </span>
            <ChevronDown size={16} className={showInstallGuide ? "is-rotated" : ""} />
          </button>

          {showInstallGuide && (
            <div className="firstrun-body">
              <ol className="install-steps">
                {current.steps.map((step, i) => (
                  <li key={step.title} className="install-step">
                    <span className="install-step-num">{i + 1}</span>
                    <div className="install-step-copy">
                      <strong>{step.title}</strong>
                      <p>{step.detail}</p>
                      {step.code && <code className="install-step-code">{step.code}</code>}
                    </div>
                  </li>
                ))}
              </ol>
              <p className="firstrun-note">
                markdown-flow is independently maintained without paid commercial code-signing
                certificates. Every official release ships with <code>SHA256SUMS</code> and signed
                GitHub Actions build attestations, and the full Rust + React source is open to
                inspect or build yourself.
              </p>
            </div>
          )}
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

        <div className="download-footer-links">
          <a
            href={FALLBACK_RELEASE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="download-all-link"
          >
            All releases, release notes &amp; SHA256SUMS on GitHub
            <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
    </div>
  );
}
