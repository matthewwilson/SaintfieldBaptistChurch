# Saintfield Baptist Church

[saintfieldbaptist.org.uk](https://www.saintfieldbaptist.org.uk)

Website for Saintfield Baptist Church, 51 Crossgar Road, Saintfield.

## Tech Stack

- **Framework:** React 18
- **Build Tool:** Vite
- **Routing:** React Router v6
- **Testing:** Vitest + jsdom
- **CI/CD:** GitHub Actions (build, test, deploy on push to master)

## Getting Started

```bash
npm install
npm start
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start dev server |
| `npm run build` | Production build to `dist/` |
| `npm test` | Run tests |

## Sermon archive

The archive is generated from SermonAudio and served as static files. To refresh it locally, add `SERMONAUDIO_API_KEY` to the ignored `.env` file and run:

```bash
node --env-file=.env node_modules/tsx/dist/cli.mjs scripts/sync-sermons.ts
# Full rebuild:
node --env-file=.env node_modules/tsx/dist/cli.mjs scripts/sync-sermons.ts --full
```

GitHub Actions refreshes the archive on Sundays at 14:30 and 21:30 UTC and Wednesdays at 23:00 UTC; it can also be run manually using **Refresh sermon archive**, with the full rebuild option selected by default. GitHub scheduled jobs can be delayed, and recordings uploaded after a refresh appear on the next run. Set `SERMONAUDIO_API_KEY` as a GitHub repository secret. The deployment also needs `FTP_HOST`, `FTP_USER`, and `FTP_PASSWORD` repository secrets. If the FTP host differs from the name on its TLS certificate, set the `FTP_TLS_SERVER_NAME` repository variable to the certificate name used by the hosting provider. The workflow needs permission to push to `master`; branch protection must allow the GitHub Actions bot to update the generated archive.

Scheduled incremental refreshes check the lightweight catalogue for new and removed sermons and changes to titles, dates, speakers, Scripture, series or media availability. They fetch details only for new or visibly changed records, reusing the existing transcripts for the rest. Transcript-only changes, including a transcript added later, are picked up by a manual full rebuild. The full rebuild fetches every sermon and available transcript again. Failed API requests stop the refresh before it publishes an incomplete catalogue. The generated archive is committed so normal builds do not require the API key. Scheduled runs deploy even when the archive is unchanged, so a previously failed deployment can recover. Before uploading, deployments remove duplicate generated Scripture and transcript files left by earlier versions; cleanup only targets known sermon IDs. Do not commit `.env` or put the key in client-side code.

The production build also generates HTML for each sermon and series, plus `dist/sitemap.xml` from the archive. Sermon pages are generated as individual HTML files; series use directory index files. The host must serve `index.html` for directories and retain the SPA fallback for older links. The generated HTML includes transcripts in an expandable section and page-specific search and sharing metadata. The generated sitemap replaces the development copy in `public` in the deployed build.

The KJV text comes from the local QuietTime BibleKit resource in `data/bible/kjv.json`. Scripture references are resolved before `npm start` and `npm run build`; the production build embeds the passages and transcripts in each sermon’s HTML. The interactive page reads that static HTML, and no Bible or transcript service is required at runtime. Generated Scripture and transcript source files are excluded from the deployed build. Unrecognised, incomplete or invalid references are omitted rather than guessed.

## Daniel Bible study microsite

The React microsite source lives in `microsites/daniel/` and shares the root React, React DOM, React Router, Vite and tooling versions. It builds to `public/daniel/`; the main site build then copies it to `dist/daniel/`. The public URL is [saintfieldbaptist.org.uk/daniel/](https://www.saintfieldbaptist.org.uk/daniel/). Study navigation retains its existing hash URLs, so study links do not depend on a host rewrite rule.

Run `npm run build:daniel` to build the microsite by itself. `npm start` and `npm run build` generate the compact KJV data from `data/bible/kjv.json` and build Daniel automatically. Vite emits hashed JS and CSS under `public/daniel/release/`; source assets and the standalone PDF live under `microsites/daniel/public/assets/`. `public/daniel/` is generated and should not be committed.

`npm run validate:daniel` checks the generated microsite, its hashed entry points, study data, assets, canonical URL and sitemap inclusion. The root `npm run typecheck` checks all Daniel TypeScript source, tests and Vite configuration using the microsite’s strict configuration. Biome lint includes the microsite source. Run `npm run test:daniel` for the Daniel unit and integration suite with coverage gates (80% statements, lines and functions; 70% branches). Scene builders and shared mesh utilities live under `src/scenes/environments/` and `src/scenes/core/`.

Both production workflows compare the complete `dist/daniel/` output, including generated KJV data, with the microsite's last successful FTPS deployment state. They skip the Daniel upload step if the files are identical. The church website deployment excludes `daniel/`, and Daniel has its own state file under that directory. Missing deployment state triggers an upload, so a first publication or failed deployment can recover on the next scheduled run.
