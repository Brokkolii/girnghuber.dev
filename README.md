# girnghuber.dev

The personal website of Patrick Girnghuber: a small portfolio that looks and works like a terminal. Every page is a real static page that works without JavaScript; typing commands is an extra way to move around. Built with [Astro](https://astro.build), in English and German.

**Status:** being reworked. The live site is the previous version until the first release of the new one (`v3.0.0`).

## Documentation

- [`design-document.md`](design-document.md): what the site is, how it's built, and every decision with its reason.
- [`todo-r1.md`](todo-r1.md): the steps to the first release.
- [`ideas.md`](ideas.md): what the site might do one day.
- [`CLAUDE.md`](CLAUDE.md): working rules, for development with Claude Code.

## Prerequisites

- **Node.js 22.12** or newer (CI uses Node 24).

## Run

```sh
npm ci            # install dependencies
npm run dev       # dev server with live reload on http://localhost:4321
npm run build     # build the static site into dist/
npm run preview   # serve the built site locally
npm run check     # build and run the HTML checks (what CI runs on every push)
npm test          # browser tests against the built site (run a build first)
```

The browser tests need Chromium once per machine: `npm run browsers`. They open every built page at phone and desktop width and fail on accessibility findings (axe-core, WCAG 2.2 AA), sideways scrolling and console errors.

## Deploy

A published GitHub release builds the site, uploads `dist/` into a folder of its own on the server and then switches the site to it in one step (`.github/workflows/deploy.yml`: one job builds, a second one without npm holds the deploy key and uploads); Caddy serves it as static files. The server's setup lives in a separate repository.
