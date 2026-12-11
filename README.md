# markdown-flow website

Marketing and interactive showcase website for [markdown-flow](https://github.com/nicholas-owen/markdown-flow) — a fast, local-first visual Markdown editor for Windows, macOS, and Linux.

## Deploying to GitHub Pages (`/markdown-flow/`)

The build is configured for the **`/markdown-flow/`** subpath (`VITE_BASE_PATH=/markdown-flow/`). Because you already have a repository named `markdown-flow` for the desktop app, you have two clean ways to serve this site at `https://<your-site>/markdown-flow/` without mixing website code into your app's `main` branch:

### Option A: Publish to your main user-site repo (`nicholas-owen.github.io`)
Keep GitHub Pages **off** on the `markdown-flow` app repo, build this site with `VITE_BASE_PATH=/markdown-flow/`, and place the contents of `dist/` into the `markdown-flow/` folder of your main site repository.

### Option B: Publish to an orphan `gh-pages` branch on `nicholas-owen/markdown-flow`
Keep the website source in its own separate repo (`markdown-flow-website`), and have GitHub Actions deploy the built `dist/` files to a dedicated `gh-pages` branch on `nicholas-owen/markdown-flow` (then set **Settings → Pages → Branch: `gh-pages`** on `markdown-flow`). Your app's `main` branch stays completely untouched.

## Syncing the Feature Guide and version locally

`sync-docs` copies `FEATURES.md` into `src/content/features.md` and the app's version from its
`package.json` into `src/content/app-version.json`. Every version label on the site reads from
that file, so a new release needs no manual edits here.

```bash
# Sync from local sibling repo ../markdown-flow (read-only)
npm run sync-docs

# Or fetch directly from GitHub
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
