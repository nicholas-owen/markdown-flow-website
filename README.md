# markdown-flow website

Marketing and interactive showcase website for [markdown-flow](https://github.com/nicholas-owen/markdown-flow) — a fast, local-first visual Markdown editor for Windows, macOS, and Linux.

## Deploying to GitHub Pages (`/markdown-flow/`)

The build is configured for the **`/markdown-flow/`** subpath (`VITE_BASE_PATH=/markdown-flow/`). Because you already have a repository named `markdown-flow` for the desktop app, you have two clean ways to serve this site at `https://<your-site>/markdown-flow/` without mixing website code into your app's `main` branch:

### Option A: Publish to your main user-site repo (`nicholas-owen.github.io`)
Keep GitHub Pages **off** on the `markdown-flow` app repo, build this site with `VITE_BASE_PATH=/markdown-flow/`, and place the contents of `dist/` into the `markdown-flow/` folder of your main site repository.

### Option B: Publish to an orphan `gh-pages` branch on `nicholas-owen/markdown-flow`
Keep the website source in its own separate repo (`markdown-flow-website`), and have GitHub Actions deploy the built `dist/` files to a dedicated `gh-pages` branch on `nicholas-owen/markdown-flow` (then set **Settings → Pages → Branch: `gh-pages`** on `markdown-flow`). Your app's `main` branch stays completely untouched.

## Syncing the Feature Guide locally

```bash
# Sync from local sibling repo ../markdown-flow/FEATURES.md (read-only)
npm run sync-docs

# Or fetch directly from GitHub
npm run sync-docs:remote
```

## Development & Build

```bash
npm install
npm run dev

# Production build for /markdown-flow/
# PowerShell:
$env:VITE_BASE_PATH="/markdown-flow/"; npm run build
```
