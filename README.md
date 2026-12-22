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

The standalone site is hosted at [saintfieldbaptist.org.uk/daniel/](https://www.saintfieldbaptist.org.uk/daniel/).
It is served directly from `public/daniel/index.html` and uses hash-based navigation, so no changes to the host's existing SPA rewrite rules are needed. Vite copies the directory into `dist/daniel/` and the normal production workflow deploys it alongside the rest of the church website.

The checked-in distribution contains the current content-addressed module release, the study notes and the required world assets. The compact KJV data is generated from `data/bible/kjv.json` during the normal prebuild, rather than maintaining a separate Bible dataset. The production build validates that the microsite, its dependencies, assets and sitemap entry are present.

Both production workflows compare the complete `dist/daniel/` output, including generated KJV data, with the microsite's last successful FTPS deployment state. They skip the Daniel upload step if the files are identical. The church website deployment excludes `daniel/`, and Daniel has its own state file under that directory. Missing deployment state triggers an upload, so a first publication or failed deployment can recover on the next scheduled run.

To update Daniel from a reviewed standalone build:

```bash
npm run import:daniel -- /path/to/daniel-site-immersive/dist
npm run generate:daniel
npm run validate:daniel
npm run build
```

The importer rebases asset URLs to `/daniel/`, stamps the module graph and notes together and updates the entry point last. It copies only referenced production assets rather than importing local repositories, old animations or image experiments. Existing release folders are retained so cached pages can finish loading. Commit the updated distribution under `public/daniel/`. The existing CI and FTPS deployment run when changes are merged to `master`.

When importing a subsequent standalone build, carry forward any fixes made to the checked-in release. In particular, the current release removes the retired Study 8 cinema and its rock texture. Study 8 uses the mountain landscape renderer.
