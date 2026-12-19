# TODO: R1 (first release of the new site, `v3.0.0`)

Steps in order. Each phase ends with something that works. The *why* behind each step is in `design-document.md` (section numbers in brackets). Written together on 2026-12-19; steps may be split, merged or reordered when we get to them.

Every step: talked through first, built on its own branch, tests for what it adds (light set until phase 6, design document 11), design document updated, then the owner reviews and merges. Nothing is released before step 25: the live site stays as it is until then.

## Phase 0: Groundwork

- [x] 1. `CLAUDE.md` with the working agreements (12), commands and rules; `README.md` pointing to the documents; `ideas.md` with the "later" list (13).
- [x] 2. CI on every push and pull request: install, build, HTML validation of `dist/` (`html-validate`).
- [x] 3. Light browser tests: Playwright in Chromium with axe-core against the built site, at 320 px and desktop width; run in CI. First tests on today's pages.

**Done when:** a push runs build, validation and browser tests, and they pass on today's site.

## Phase 1: The frame, without JavaScript

- [x] 4. Astro settings: trailing slashes on every link (5.6), no inlined stylesheets or scripts (10). Build checks: no inline `<script>`/`<style>`/`style=""`, no comments in served files, size budgets (9).
- [ ] 5. Languages (4.1): i18n routing (English at `/`, German under `/de/`, same paths), dictionaries `en`/`de` with a check for missing keys, `lang` per page, `hreflang` alternates, the language link. Check that every page exists in both languages (with a temporary list of allowed gaps that must be empty by step 25).
  - **Outlined 2026-12-19, not started.** Plan: `site` and `i18n` in `astro.config.mjs`; one route file per page for both languages (`src/pages/[...lang]/…`, `getStaticPaths` with no `lang` and `lang: "de"`); `<html lang>`, `hreflang` alternates with `x-default`, the language link with `lang`/`hreflang`; dictionaries `src/i18n/en.ts`, `de.ts` and `t(lang, key)`, a missing German key fails the build; the placeholder home bilingual, privacy and imprint stay English until step 9; `check-dist.mjs` checks counterparts, `lang`, alternates and the language link (allowed gaps `/privacy/`, `/imprint/` until step 14).
  - **Open questions for the owner:** (1) one route file per page with `[...lang]` (recommended) or separate files under `src/pages/de/`? (2) Language link text "Deutsch"/"English" (recommended) or "DE"/"EN"? (3) Add `npm run browsers` (install with `PLAYWRIGHT_SKIP_BROWSER_GC=1`) in this step?
- [ ] 6. Tokens (6.4): palette and meanings, green on dark, system monospace; contrast of every pairing measured and written into the design document.
- [ ] 7. Page layout (5.2, 6.1): header, `<main>`, command line (a plain form to `/help/` for now), nav (menu on phones), footer with the legal links, skip link. Prototype and decide: `<main>` scrolls, or the page scrolls with a sticky command line.
- [ ] 8. The command list (5.4): one module; nav and the help page generated from it, in both languages. Type checking (`astro check`) added to `npm run check` (owner, 2026-12-19).
- [ ] 9. Imprint and privacy policy moved into the new layout as Markdown (today's text; imprint also in German). The light Markdown layout is removed.
- [ ] 10. Security page and 404 page, both languages.

**Done when:** every page works without JavaScript in both languages, at 320 px, with no axe findings. (The old home page was already replaced by a plain placeholder in step 3, owner's call.)

## Phase 2: Content (written together, 4)

- [ ] 11. Home: the welcome text, English and German.
- [ ] 12. Projects: greenlit (`gotgreenlit.com`) and this website; nothing about `vps-infra`.
- [ ] 13. Contact: Matrix, Bluesky, email.
- [ ] 14. Privacy policy rewritten (8): greenlit's new address, backups, Matrix logs as they are, browser storage (command history in `sessionStorage`, the CRT switch in `localStorage`), new date; German translation marked as such, English binding. Imprint checked.

**Done when:** all content is final in both languages; the allowed-gaps list from step 5 is empty.

## Phase 3: The command line

- [ ] 15. The script (5.3 A, 5.5): one external module; page commands lead to the page in the current language, aliases, a leading `/`, unknown command in the status line. Tests run with the planned security policy (10) so violations show.
- [ ] 16. Local commands: `clear`, `lang en|de`; history with ↑/↓ in `sessionStorage`; Esc clears.

**Done when:** every page is reachable by typing, in both languages, by keyboard only; without JavaScript Enter still leads to the help page.

## Phase 4: CRT look (6)

- [ ] 17. The bezel: one SVG (drawn by the owner, cleaned and sliced together), `border-image` without `fill`, thinner on small screens, content inside the glass.
- [ ] 18. Static effects: scanlines and glow as one decorative overlay; dropped with `prefers-contrast: more` and `prefers-reduced-transparency: reduce`; contrast measured through the overlay.
- [ ] 19. Moving effects, started only by the script and never with reduced motion; `crt on|off` remembered in `localStorage`; decide whether there's also a visible button.

**Done when:** the CRT look is complete, off for reduced motion, switchable, and every page still passes axe and the contrast numbers.

## Phase 5: Server side (owner, `vps-infra`)

- [ ] 20. Write down the Caddy changes the site needs (10): the security policy header, `handle_errors` serving `/404.html`, optional long caching for `/_astro/`. The owner makes them in a `vps-infra` pull request, released before step 25.

**Done when:** the changes are live (they don't affect today's site: no scripts, no 404 page yet).

## Phase 6: Release `v3.0.0`

- [ ] 21. Full browser tests (11): Firefox and WebKit added, keyboard tests, tests without JavaScript, accessibility-tree snapshots.
- [ ] 22. Remaining build checks: internal links resolve, `security.txt` expiry.
- [ ] 23. Read-through: every page in both languages, on a phone and with a screen reader (owner).
- [ ] 24. Facts in the privacy policy checked once more against the server and greenlit.
- [ ] 25. The known exceptions in `scripts/check-dist.mjs` are gone. `deploy.yml`: run `npm run check` before uploading, actions updated to the versions `ci.yml` uses (owner, 2026-12-19). Release `v3.0.0`; check the live site: headers, redirects, 404, `.well-known` files (Matrix and `security.txt`), budgets.

**Done when:** the new site is live and the full test set runs on every push.
