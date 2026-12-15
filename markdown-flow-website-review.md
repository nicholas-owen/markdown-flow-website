# markdown-flow website: review and changes

Review of the marketing site (source: `markdown-flow-website`, live at
<https://nicholas-owen.github.io/markdown-flow/>), carried out on 11 December 2026 against
commit `f53b11a`, and the patch that fixes most of what it found.

- **Patch:** `markdown-flow-website-review-fixes.patch` (28 files, +748 / −100), in the same folder as this document
- **How it was checked:** read the source, went through the live site at 1440px, 800px and phone width in dark and light themes, then tested the patched build in a browser

## Contents

1. [Summary](#summary)
2. [Review comments and what happened to each](#review-comments-and-what-happened-to-each)
3. [Changes in the patch](#changes-in-the-patch)
4. [Files changed](#files-changed)
5. [How it was tested](#how-it-was-tested)
6. [Applying the patch](#applying-the-patch)
7. [Still open](#still-open)

## Summary

The site looks good. It feels calm and well made, which suits a writing tool. The Newsreader
serif headlines with an italic accent word ("*Flowing* into form", "Click a diagram. *Write
clean Mermaid.*") give it character. The dark glass cards and drifting dots sit well behind
the content, and the light theme is just as good. Hands-on demos instead of feature bullets are
the right call: an editor you can type in, a diagram you can click, focus mode, the image
blocker. It stands up next to the Obsidian, Typora and Zed sites. The guide page is clean too,
with a sticky contents list, searchable tables, and shortcuts that switch between Windows and
macOS.

The most important problems were:

- **Claims the app's own docs contradict.** These matter most, because the pitch is privacy and honesty.
- **Keyboard shortcuts that clash with the browser.**
- **A nav that breaks on narrow screens.**
- **Fonts loaded from Google.** Every visit sent the visitor's IP to Google, which sits awkwardly with the privacy message.

The patch fixes all of these. A few look-and-feel points are left for you to decide (see
[Still open](#still-open)).

Status key: ✅ fixed in the patch · ◐ partly done · ⬜ not changed · ✋ your decision

## Review comments and what happened to each

### Look and feel

| # | Comment | Status |
|---|---------|--------|
| 1 | **No real picture of the app.** Every visual is a web mock-up. | ✋ Decided against. The interactive mock-up already looks like the app, so it stands in for a screenshot. |
| 2 | **The demo's headings are upside down.** In the workbench preview the H2 "Try editing right here" showed at 48px, bigger than the 28px H1. The cause was `.section-block h2`, which beat `.wb-h2` on specificity. | ✅ The section heading rule now applies only to section headers. The demo's H1 is 28px and its H2 about 17px. |
| 3 | **The nav breaks below about 900px.** The wordmark wrapped to "markdown- / flow", "Get v0.5.1" split over two lines, and phones had no menu. The guide was only reachable from the footer, because the palette needed Ctrl+P. | ✅ The text links hide below 1100px and a menu button that opens the palette takes their place. The wordmark and the Get button no longer wrap. |
| 4 | **The workbench is cramped on phones.** Split view left the source pane two lines tall. | ✅ It opens in Visual view below 700px. |
| 5 | **Ligatures in the source pane.** JetBrains Mono turned `<!--` and `-->` into arrows, which is odd in a demo about plain Markdown. | ✅ `font-variant-ligatures: none` on the source textarea. |
| 6 | **"Native on Windows, macOS & *Linux.*"** leaves "Linux." alone on its second line. | ⬜ Not changed. |
| 7 | **The "0m → 500m depth" section** is fun, but it's the one gimmicky part. | ✋ Not changed. Up to you. |
| 8 | **No `og:` tags,** so shared links show no preview card. | ✅ Added `og:` and `twitter:` tags, a canonical link and a 1200×630 card image, plus a script that regenerates the image. |
| 9 | **The hero badge wrapped untidily on phones.** | ✅ It now fits on one line. The dot and version are hidden on small screens. |

### Claims the app's own docs contradict

| # | Comment | Status |
|---|---------|--------|
| 10 | **Inline notes called "private" in two places:** the demo task ("read *private* comments") and the exports card ("omit *private* inline notes"). FEATURES.md says the opposite: anyone who opens the file can read them. | ✅ The task now says "Click a note bubble to read its comment", and the exports card says "leave out inline notes". |
| 11 | **"The only network request is an optional check on GitHub Releases"** isn't true. The app also contacts GitHub for repository sign-in, and loads web pictures after you click Show. The site advertises both a few cards away. | ✅ The telemetry card now says the app loads nothing from the web on its own. It names the update check (which can be turned off), GitHub sign-in, and web pictures after Show. |
| 12 | **The keyboard hints say "Ctrl P" even on a Mac.** | ✅ Hints show ⌘ on Apple platforms and Ctrl elsewhere. |
| — | The rest matches the app: v0.5.1, Mermaid 12, the universal macOS build, Linux on x64 and ARM, build attestations and SHA256SUMS. | No change needed. |

### Code

| # | Comment | Status |
|---|---------|--------|
| 13 | **Ctrl/⌘+P was taken over across the whole page,** so visitors couldn't print it. | ✅ The page palette now opens with Ctrl/⌘+K. The browser's print shortcut works again. |
| 14 | **Ctrl+1/2/3 are the browser's tab-switch keys,** so the hint could send visitors to another tab. | ✅ Ctrl/⌘+1/2/3 and Ctrl/⌘+P now work only while the workbench has focus, as they do in the app. |
| 15 | **A code comment said the shortcuts were skipped while typing,** but nothing checked for that, so they fired inside the guide's search box. | ✅ Fixed by the change in 14: the handler sits on the workbench, not the whole page. |
| 16 | **The palette showed T, G and D shortcuts** that weren't wired up. | ✅ Labels removed. |
| 17 | **The palette had no focus trap,** and `role="dialog"` was on the backdrop instead of the card. | ✅ `role="dialog"`, `aria-modal` and `aria-label` moved to the card. Tab keeps focus on the search input, which now has a label. |
| 18 | **The "Security Policy" footer link** opened the form for a new vulnerability report. | ✅ Renamed "Report a Vulnerability". |
| 19 | **The theme choice wasn't saved and ignored the system setting.** Light mode reset on reload. | ◐ The choice is now saved, and a small inline script applies a saved light theme before first paint, so there's no dark flash. First-time visitors still get dark; the system setting isn't followed. |
| 20 | **"v0.5.1" was typed by hand in five or six places.** | ✅ One `APP_VERSION` constant reads `src/content/app-version.json`. `sync-docs` now copies the version from the app's `package.json` into that file. |
| 21 | **Housekeeping:** `vite.config.ts` duplicated the `.mjs` file Vite actually uses, and `build:pages` repeated the base path CI sets. | ✅ Both removed. |

### Security

The site is low risk: it's static, holds no user data, uses no `dangerouslySetInnerHTML`, and
external links use `rel="noopener noreferrer"`.

| # | Comment | Status |
|---|---------|--------|
| 22 | **Pin the deploy action to a commit.** `peaceiris/actions-gh-pages@v4` was pinned only by tag but holds `PAGES_DEPLOY_TOKEN`, which can write to the app repo. | ✅ `checkout`, `setup-node` and `actions-gh-pages` are pinned to full commit SHAs. `checkout` uses `persist-credentials: false`. A comment says to keep the token fine-grained. ✋ You still need to check the token itself (see [Still open](#still-open)). |
| 23 | **Google Fonts sends every visitor's IP to Google** (a German court has ruled this breaches GDPR) and loaded all of Noto Serif JP for the single 流 character. | ✅ Inter, Newsreader and JetBrains Mono are self-hosted through `@fontsource-variable`. For 流, only the two 13 KB Noto Serif JP pieces that contain it are bundled, with the font's OFL licence. The page now makes no requests to outside hosts. |
| 24 | **Check link schemes in the guide.** Links from FEATURES.md were rendered as-is. | ✅ `isSafeExternalHref` allows only http and https. Any other link shows as plain text. |
| 25 | **Optionally add a Content Security Policy.** | ✅ The production build adds a CSP `<meta>` tag, with the inline theme script allowed by its SHA-256 hash. |
| — | The JS bundle is 320 KB (99 KB gzipped), which is fine. The live site logged no console errors. | No change needed. |

## Changes in the patch

### Wording

- **Demo task:** "Click a note bubble to read its comment" (was "Click any note bubble to read private comments").
- **Exports card:** "leave out inline notes" (was "omit private inline notes").
- **Telemetry card:** the app loads nothing from the web on its own. It contacts GitHub only for update checks, which can be turned off, and for repository sign-in. Web pictures load only after Show.
- **Footer:** "Report a Vulnerability".
- **Hero:** "Press ⌘K / Ctrl K anywhere". Workbench hints say the shortcuts work "inside the window".

### Keyboard and command palette

- **Page palette:** Ctrl/⌘+K, ignored when Alt is held. Ctrl/⌘+P is left to the browser on the rest of the page.
- **Workbench:** the shell is focusable (`tabIndex={-1}`, no focus outline). Its own `onKeyDown` handles Ctrl/⌘+1/2/3 to switch views and Ctrl/⌘+P to open the palette, ignoring Alt and Shift.
- **Labels:** `src/platform.ts` provides `MOD_KEY` and `shortcut(key)`, which show ⌘ on Apple platforms and Ctrl elsewhere.
- **Palette:** dead T/G/D labels removed. Dialog semantics are on the card. Tab keeps focus on the "Search commands" input.

### Layout and styling (`src/styles/app.css`)

- **Headings:** `.section-block h2` became `.section-header-split h2, .section-header-center h2` (and the same for `em`), so section sizes no longer leak into the demo.
- **Source pane:** `font-variant-ligatures: none` on `.wb-source-textarea`.
- **Nav:** no wrapping or shrinking for the brand, wordmark, chip, command button and download button.
- **At 1100px and below:** the nav links hide and `.nav-menu-btn` shows. It opens the palette.
- **At 560px and below:**
  - Tighter nav padding.
  - The chip, command button and download version are hidden.
  - The hero badge is on one line at 0.76rem, with its dot and version hidden.
- **Small fixes:** the workbench shell has no focus outline, and `.kanji-seal` won't shrink.
- **Phones:** below 700px the workbench starts in Visual view (in `InteractiveWorkbench.tsx`).

### Theme

- **Saved choice:** stored in `localStorage` under `mf-theme`, with dark as the default.
- **No flash:** an inline script in `index.html` applies a saved light theme before first paint.

### Version in one place

- **New files:** `src/version.ts` exports `APP_VERSION` and `APP_VERSION_LABEL` from the new `src/content/app-version.json` (`0.5.1`).
- **Where it's used:** the nav, hero, download hub and guide all read the constant.
- **Syncing:** `scripts/sync-features.mjs` now syncs both FEATURES.md and the app version. `FEATURES_URL` and `APP_PACKAGE_URL` override the sources. `tsconfig.json` gains `resolveJsonModule`.

### Fonts

- **Packages:** `@fontsource-variable/inter`, `newsreader` and `jetbrains-mono` (^5.3.1).
- **`src/styles/fonts.css`** imports them and declares "Noto Serif JP" 700 and 900, limited to `U+6D41` (流). The woff2 files are in `src/assets/fonts/`, with `NotoSerifJP-OFL.txt`.
- **Font names:** `tokens.css` lists the variable font families first.
- **Load order:** `main.tsx` imports `fonts.css` before the tokens.
- **Background:** `BackgroundCanvas.tsx` redraws once the 流 font has loaded, instead of keeping a stand-in font.
- **Removed:** the Google Fonts links and preconnects in `index.html`.

### Content Security Policy

`vite.config.mjs` has a `contentSecurityPolicy()` plugin that runs only on build. It hashes the
inline scripts and inserts this tag after the charset meta:

```
default-src 'self'; script-src 'self' 'sha256-…'; style-src 'self'; img-src 'self' data:;
font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'
```

### Link previews

- **Tags in `index.html`:**
  - canonical link and `theme-color` (#0c0d11)
  - `og:type`, `og:site_name`, `og:title`, `og:description` and `og:url`
  - `og:image` with its width, height and alt text
  - `twitter:card` set to `summary_large_image`
- **Image:** `public/og-card.png` (1200×630, 179 KB). It shows the hero headline in Newsreader, the logo and wordmark, the dot constellation, a faint 流 and three chips. It has no app screenshot.
- **Generator:** `scripts/make-og-card.mjs`, run with `npm run og-card`. It builds the card as HTML with the site's own fonts and screenshots it with headless Edge or Chrome (`CHROME_PATH` overrides the browser).
  - The wording is kept in constants at the top of the file.
  - It waits for the screenshot to finish before copying it into `public/`.
  - It checks the result is 1200×630.
- **README:** a new "Link-preview card" section.

### Deploy workflow and housekeeping

- **Pinned actions in `.github/workflows/deploy.yml`:**
  - `actions/checkout@11d5960…` (v4.4.0), with `persist-credentials: false`
  - `actions/setup-node@49933ea…` (v4.4.0)
  - `peaceiris/actions-gh-pages@84c30a8…` (v4.1.0)
- **Token comment:** says to keep the token fine-grained (markdown-flow only, Contents read/write).
- **Removed:** `vite.config.ts` and the `build:pages` script.
- **README:** documents the version sync and the card generator.

## Files changed

| File | Change |
|------|--------|
| `.github/workflows/deploy.yml` | Actions pinned to commits; no persisted credentials |
| `README.md` | Version sync and link-preview card sections |
| `index.html` | Google Fonts removed; share tags, canonical link, theme script |
| `package.json`, `package-lock.json` | Font packages; `og-card` script; `build:pages` removed |
| `public/og-card.png` | New share card |
| `scripts/make-og-card.mjs` | New card generator |
| `scripts/sync-features.mjs` | Also syncs the app version |
| `src/App.tsx` | Ctrl/⌘+K palette, menu button, saved theme, version constant, footer wording |
| `src/assets/fonts/*` | 流 font pieces and their licence |
| `src/components/BackgroundCanvas.tsx` | Redraws when the 流 font loads |
| `src/components/CommandPalette.tsx` | Dead labels removed; dialog semantics and focus |
| `src/components/DownloadHub.tsx` | Version constant |
| `src/components/FeatureGuide.tsx` | Version constant; link scheme check |
| `src/components/InteractiveWorkbench.tsx` | Shortcuts scoped to the workbench; Visual on phones; task wording |
| `src/components/PrivacyShowcase.tsx` | Notes and network wording |
| `src/content/app-version.json`, `src/version.ts` | New: the version in one place |
| `src/platform.ts` | New: ⌘ or Ctrl labels |
| `src/main.tsx`, `src/styles/fonts.css`, `src/styles/tokens.css` | Self-hosted fonts |
| `src/styles/app.css` | Heading fix, ligatures, nav and mobile layout |
| `tsconfig.json` | `resolveJsonModule` |
| `vite.config.mjs` | CSP plugin |
| `vite.config.ts` | Deleted |

## How it was tested

- **Builds:** `tsc --noEmit` and `npm run build` pass.
- **Preview at 1440px (`vite preview`):**
  - No console errors and no CSP violations.
  - Every font loads from the site itself; there are no outside requests.
  - Demo H1 is 28px and H2 17px, while section headings stay at 48px. The source pane shows no ligatures.
  - Ctrl+P and Ctrl+1 on the page aren't intercepted. Inside the workbench, Ctrl+1/2/3 switch views and Ctrl+P opens the palette.
  - Ctrl+K opens the palette with focus on the search box. Tab keeps focus there, and Esc closes it.
  - Light theme survives a reload.
- **At 1000px:** the nav fits on one line with the menu button.
- **At 375px (phone):**
  - No sideways scrolling, and the nav is 52px tall.
  - The workbench starts in Visual.
  - The menu button opens the palette.
  - The hero badge fits on one line.
- **Share card:** `npm run og-card` reproduces the shipped image byte-for-byte.
- **Patch:** `git apply --check` against the website repo passes.

## Applying the patch

From the website repo:

```powershell
git apply --binary "C:\Users\Nick\AppData\Local\Temp\claude\s\177360710385\scratchpad\markdown-flow-website-review-fixes.patch"
```

```powershell
npm install
```

The patch leaves `src/content/features.md` as it is. CI syncs it on deploy.

## Still open

- ✋ **Deploy token:** check that `PAGES_DEPLOY_TOKEN` is fine-grained and limited to `markdown-flow` with Contents read/write only.
- ✋ **Pinned actions untested:** the workflow hasn't run with the pinned commits yet. The first deploy will show whether it works.
- ✋ **Shortcut change:** the page palette now opens with Ctrl/⌘+K instead of Ctrl+P. This is a deliberate design change.
- ⬜ **Lone "Linux.":** "Linux." sits alone on its own line in the download heading.
- ✋ **Depth section:** the "0m → 500m" section is the one gimmicky part.
- ⬜ **Palette as a mobile menu:** it lists the Appearance items first. Navigation would serve phone visitors better at the top.
- ⬜ **Dark-mode logo:** the left panel is drawn in the same light blue (#7fb2e5) as two of its lines. That makes the three slanted marks and the top line nearly invisible, leaving only the orange line. The share card copies this. It would be a small colour change to the `.lm-*` dark-theme rules in `app.css`.
- ◐ **System theme:** the saved choice works, but first-time visitors always get dark. The site could follow `prefers-color-scheme` instead.
- **Link previews after deploy:** test by pasting the link into Slack or Discord. Links shared before the card existed may show the old text-only preview for a while.
