# girnghuber.dev

Personal website of Patrick Girnghuber, being reworked into a small portfolio that looks and works like a terminal: every page is a real static page; typing commands is an extra way to move around, never the only one. Astro 7, static output, no framework at runtime, English and German.

## Where things stand (2026-12-19)

- **Design done, building starts:** `design-document.md` is accepted as the direction; `todo-r1.md` lists the steps to the first release of the new site (`v3.0.0`).
- **The live site is the old one** until step 25: only a published GitHub release deploys, so work on `main` changes nothing live.
- Hosted as static files on a Hetzner VPS behind Caddy; the server setup is the private repo `Brokkolii/vps-infra`.
- **Steps 1–5 are done** (groundwork: docs, CI, browser tests, build checks; languages). **Next: step 6 (tokens).**
- **Open outside this repo:** greenlit's Playwright browsers were deleted from the shared cache on 2026-12-19 (see "Lessons learned"); the owner reinstalls them with greenlit's README command before greenlit's next browser test run, and decides whether to set `PLAYWRIGHT_SKIP_BROWSER_GC=1` in the shell profile.

## Documents (read before changing things)

| File | What |
|------|------|
| `design-document.md` | **Source of truth**: purpose, principles, pages, architecture, look, accessibility, legal, budgets, security, tests, working agreements; every decision with its reason, the owner and a date |
| `todo-r1.md` | Steps to the first release, in phases with a "done when" |
| `ideas.md` | Everything the site might do one day: one list, no order |
| `README.md` | What this is, how to run it, how it deploys |

## Commands

```sh
npm ci              # install (also once in every new worktree: node_modules isn't shared)
npm run dev         # dev server on :4321, live reload
npm run build       # static site into dist/
npm run preview     # serve dist/ locally
npm run check       # build + HTML validation + dist/ checks; what CI runs (keep it fast, under a second today)
npm run validate    # only the HTML checks on an existing dist/
npm test            # browser tests (Chromium, axe) against an existing dist/: build first; about 2 s today
npm run browsers    # install Chromium for the tests, once per machine (about 130 MB); never deletes other projects' browsers
```

CI: `.github/workflows/ci.yml` runs `npm run check` and, in a parallel job, the browser tests on every push (any branch). Before handing over a step, run both `npm run check` and `npm test`. Deploy: `deploy.yml`, on published releases only. **Speed until the first release** (owner, 2026-12-19): checks stay fast and few while nothing new is live; slow ones wait for phase 6.

## Site rules (details in the design document)

- **Content first:** every page is complete, readable and navigable without JavaScript (2, 5.1). The script only adds behaviour; if it fails, links, nav and footer still work.
- **One command list** (`src/commands.ts`, from step 8) feeds the nav, the help page and the script (5.4). A new page or command is added there, nowhere else.
- **No inline scripts, styles or `style=""`** in built pages; scripts are external modules (10). The planned security policy is `script-src 'self'; style-src 'self'`. `astro.config.mjs` makes Astro emit every `<style>` and `<script>` as a file; never use `is:inline` (except data blocks such as `type="application/json"`). `scripts/check-dist.mjs` fails on anything inline, on comments, on internal links without `/`, and on the budgets; known exceptions are listed in it with a reason and must be gone by step 25.
- **No comments in served files** (anything that ends up in `dist/`): explanations go into the design document (10).
- **Two languages** (4.1): English at `/`, German under `/de/`, same paths. Every visible text comes from the dictionaries (`src/i18n/en.ts`, `de.ts`, `t(lang, key)`), never written into a component; every page exists in both languages. A page is a shared component in `src/views/` plus two three-line route files (`src/pages/x.astro`, `src/pages/de/x.astro`); `BaseLayout` handles `lang`, alternates and the language link. Pages not yet translated go into `src/i18n/english-only.json` (empty by step 14). The English legal texts are binding.
- **Links end with `/`** (`/privacy/`): Caddy redirects `/privacy` to `/privacy/` (5.6).
- **Look** (6): colours only through semantic tokens (two layers, palette and meaning); BEM class names; mobile first; system monospace, no web fonts. Check contrast after every colour change and write the numbers into the design document.
- **Accessibility** (7): WCAG 2.2 AA; one `<h1>` per page naming its content; the command line is labelled and never hidden from screen readers; no autofocus; anything that moves respects `prefers-reduced-motion`.
- **Privacy** (8): no cookies, no analytics, no requests to other sites. When what the site stores (browser storage) or what the server logs changes, the privacy policy changes in the same step.
- **Budgets** (9): per page HTML 14 KB, all JS 5 KB, all CSS 6 KB (compressed).
- **`public/.well-known/`** holds `security.txt` and the Matrix files that federation needs; a deploy must never drop them (they may move to `vps-infra` later, see `ideas.md`).
- **Public repo:** nothing private in commits or documents (server internals, secrets, private repos' contents). `vps-infra` is not mentioned on the site.

## Working agreements with the owner

- **Talk before building.** Before a step: ask every open question, assume only what the design document states clearly, outline the plan, wait for the owner's go. **Stop after each step** so the owner can review; don't start the next one.
- **Explain decisions and trade-offs**, Astro and front-end ones included: the owner wants to understand them. Give a recommendation; ask on real decisions; on risky calls pick the safest option or ask.
- **Never work on `main`; one worktree per step** (owner, 2026-12-19: ready for several sessions at once). Each step starts in its own worktree under `.claude/worktrees/<name>`, on its own branch from the latest `origin/main` (`feat/…`, `docs/…`, `fix/…`). Commit to that branch.
- **No pull requests** (owner, 2026-12-19): after the owner approved the step, rebase the branch on the latest `main` (and run the checks again if `main` moved), merge into `main`, push, then remove the worktree and the branch. Never merge or push to `main` without that approval.
- **Every step:** tests for what it adds (light set until phase 6: design document 11), the design document updated, the step's box in `todo-r1.md` ticked.
- **Don't watch or wait for CI runs;** the owner reports a failed run and we look at it together.
- **Releases are the owner's.** Never create a tag or a release.
- **greenlit and `vps-infra` are only read** from here. Changes the site needs on the server are written down for the owner (`todo-r1.md` step 20).
- Never use a bare `git stash` (the stash is shared by all worktrees). Don't throw away uncommitted work.
- Commit messages end with the Co-Authored-By line given by the environment.

## Lessons learned (gotchas)

- Caddy answers a directory path without the slash with a 308 to the path with it: link with the slash.
- Unknown paths get an empty 404 (and a `Server` header) until Caddy serves `404.html` (step 20).
- Browser tests find pages by looking for `index.html` in `dist/`: a new page is tested without touching the tests, but only after a build. They run on port 4322 (`astro preview`), so the dev server on 4321 can keep running.
- **Playwright's browser cache is shared with greenlit and cleans itself up:** each Node `node_modules` registers itself in `~/.cache/ms-playwright/.links`; every `playwright install` deletes the browsers no registered installation claims. greenlit's Java Playwright doesn't register, so **an install from here deleted greenlit's browsers** (2026-12-19), and removing a worktree (its registration dangles) let an install elsewhere delete ours. Install only with `npm run browsers` (sets `PLAYWRIGHT_SKIP_BROWSER_GC=1`), never with a bare `npx playwright install`. If tests say "Executable doesn't exist", run `npm run browsers`. After a merge, run `npm ci` in the main folder.
- A new, untracked file can't be restored with `git checkout`: when changing a file on purpose to test a check, copy it first (outside `src/`).
- The shell is zsh: unquoted variables don't split into words (`${=VAR}`).
