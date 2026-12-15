# markdown-flow website

Marketing and interactive showcase website for [markdown-flow](https://github.com/nicholas-owen/markdown-flow) — a fast, local-first visual Markdown editor for Windows, macOS, and Linux.

## Refreshing the live site after a new app release

Every deploy automatically pulls the latest `FEATURES.md`, `GITHUB-GUIDE.md`, light + `_dark` guide images, version number, and direct installer download links from `nicholas-owen/markdown-flow`:

1. **Publish the release on `markdown-flow`:** On [markdown-flow/releases](https://github.com/nicholas-owen/markdown-flow/releases), make sure the new release is **published** (not still a *Draft*) with all installers attached, and that `main` has the latest `FEATURES.md`, `GITHUB-GUIDE.md`, `package.json`, and `assets/guides/github/`.
2. **Trigger the website workflow:** Go to [markdown-flow-website/actions](https://github.com/nicholas-owen/markdown-flow-website/actions) → **Deploy to `/markdown-flow/`** → **Run workflow** (branch `main`) → **Run workflow**.

In ~45 seconds, the workflow syncs everything from GitHub, rebuilds for `/markdown-flow/`, and pushes `dist/` to the `gh-pages` branch of `nicholas-owen/markdown-flow`.

## Deploying to GitHub Pages (`/markdown-flow/`)

The website deploys automatically from this repository (`markdown-flow-website`) to an orphan **`gh-pages`** branch on `nicholas-owen/markdown-flow` via `.github/workflows/deploy.yml` (using the `PAGES_DEPLOY_TOKEN` repository secret), serving the site at `https://nicholas-owen.github.io/markdown-flow/` without touching the app's `main` branch.

## Syncing guides, images, version & release links locally

`sync-docs` copies:
- `FEATURES.md` → `src/content/features.md`
- `GITHUB-GUIDE.md` → `src/content/github-guide.md` (plus all referenced light and `*_dark` images → `public/assets/guides/github/`)
- App version from `package.json` → `src/content/app-version.json`
- Latest published GitHub Release installer URLs & sizes → `src/content/release-assets.json`

```bash
# Sync from local sibling repo ../markdown-flow (read-only) + GitHub Releases API
npm run sync-docs

# Or fetch everything directly from GitHub
npm run sync-docs:remote
```

## Link-preview card

`public/og-card.png` is the 1200×630 picture that Slack, Discord, X, LinkedIn and iMessage show
when someone shares the site's link (`og:image` in `index.html`). It's generated from
`scripts/make-og-card.mjs`, which lays the card out in HTML with the site's own fonts and
screenshots it with headless Edge or Chrome. After changing the wording, colours or logo:

```bash
npm install        # the fonts come from node_modules
npm run og-card    # rewrites public/og-card.png
```

Set `CHROME_PATH` if your browser isn't found, and add `-- --keep-html` to keep the page for
tweaking in a browser. Sites cache previews, so an old link may show the previous card for a while.

## Development & Build

```bash
npm install
npm run dev

# Production build for /markdown-flow/
# PowerShell:
$env:VITE_BASE_PATH="/markdown-flow/"; npm run build
```
