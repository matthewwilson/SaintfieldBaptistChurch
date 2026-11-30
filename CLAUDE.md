# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start        # Vite dev server
npm run build    # Production build to dist/, then prerenders per-page HTML and sitemap.xml
npm test         # Run all tests (Vitest + jsdom)
npm run lint     # Check lint, formatting, and import order (runs in CI)
npm run lint:fix # Auto-fix all lint and formatting issues
npm run format   # Format all files
```

Node version: 22.12.0

## Architecture

React 18 SPA using Vite, React Router v6, and Bootstrap 5. Deployed to FTP via GitHub Actions on push to master.

### Entry Flow

`index.html` → `src/main.js` → `src/App.jsx` (routes) → `SBC` layout wrapper (Header + main + Footer)

### Routing

All routes defined in `src/App.jsx`. Uses `<BrowserRouter>` with `<SBC>` as the layout wrapper. The `/about/*` route uses a wildcard for nested subpages handled by `PageSidebar`.

### Page Layout Patterns

**Multi-section page** (About page):
```
Page → PageBanner → PageSidebar → PageSection[]
```
`PageSidebar` manages section switching via URL path matching. Paths are compared ignoring a trailing slash. It calls `onSectionChange(bannerImageUrl, title, bannerMobilePosition)` to update the parent's banner; `AboutPage` picks the section's SEO entry from `src/seo/pages.js` by path. Each `PageSection` supports collapsible "Show More/Less" on mobile.

**Simple page with banner** (Contact, Giving):
```
Page → PageBanner + content
```
Add the page's SEO entry to `src/seo/pages.js` and render `<PageMeta page={pageFor('/path/')} />`.

**Standalone page** (Home, Sermons, Live, 404):
These render `PageMeta` directly.

### SEO

Page titles, descriptions and images live in `src/seo/pages.js`; sermon series live in `src/seo/sermonSeries.js` (newest first, title must match SermonAudio exactly). Both feed:
- `PageMeta.jsx`, which sets the tags client-side via react-helmet
- `scripts/prerender.mjs`, which runs after `vite build` and writes `dist/<path>/index.html` for each page with the tags already in the HTML, plus `dist/sitemap.xml`. Crawlers read these, so the static HTML is what search results show.

Prerendered pages are folders, and the host 301-redirects `/live` to `/live/`, so canonical page URLs end in a slash; internal links should use that form. Series titles containing `?` are not prerendered. The host's `.htaccess` is not in this repo; it falls back to `index.html` for paths with no file. JSON-LD Church structured data is in `index.html`.

### SermonAudio Integration

Sermon pages embed iframes from `embed.sermonaudio.com`. Three components in `src/components/sermons/`:
- `SermonAudioSeries` — series browser iframe
- `SermonAudioSermon` — single sermon player iframe (150px height)
- `SermonsPage` — main sermons listing iframe

### Homepage Slider

`HomePageSlider.jsx` contains a hardcoded slides array with sermon series and events. Uses `react-slick` with auto-play. When adding a series slide, add the series to `src/seo/sermonSeries.js` and link it with `seriesPath(title)`.

### Linting & Formatting

Uses [Biome](https://biomejs.dev/) for linting, formatting, and import sorting. Config in `biome.json`. CI runs `npm run lint` on every PR and push to master. Run `npm run lint:fix` to auto-fix issues locally. Style: single quotes, 2-space indent, 120 line width, semicolons always.

### Legacy Notes

- `index.html` has an HTTP→HTTPS redirect script scoped to the production domain
