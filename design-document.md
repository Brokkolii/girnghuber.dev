# Design document: girnghuber.dev

**Status: accepted as the direction (owner, 2026-12-19).** Built from the ideas of an earlier AI chat, checked against the current site, greenlit's rules and the server it runs on. Decisions carry the owner's name and a date (as in greenlit); what is still open is in section 15. The step list to the first release is written together from this document (section 12).

This repo is **public**. greenlit and the server setup (`vps-infra`) are private repos: this document names them, but carries no server details beyond what anyone can see from outside (headers, redirects, DNS).

## 1. Purpose

The personal website of Patrick Girnghuber, reworked from one flashy landing page into a small **portfolio that looks and works like a terminal**: visitors can type commands, but never have to. It shows who I am, what I build (greenlit first) and how to reach me, and carries the legal pages. The terminal leaves room for fun later (games, easter eggs) without becoming a requirement for anything.

## 2. Guiding principles

- **Content first.** Every page is a real static HTML page with all its content. It works without JavaScript, for crawlers, link previews, reader mode and find-in-page. The terminal is a skin plus an extra way to move around, never the only way.
- **Accessible as a portfolio piece.** One version for everyone, no "accessible version" beside it. Target WCAG 2.2 AA, checked automatically in real browsers (as greenlit does).
- **Small and fast.** No framework at runtime, no web fonts, no libraries, no third-party requests. Budgets are numbers that CI checks (section 9).
- **Static.** No server code. Caddy serves files; anything a server would do (headers, error pages) is Caddy config in `vps-infra`.
- **Private by default.** No cookies, no analytics, no trackers, no embeds. Whatever stays in the browser (if anything) is named in the privacy policy.
- **Small steps.** Each step is talked through, built, reviewed by the owner and merged before the next one (section 12).

## 3. Where things stand (2026-12-19)

**The site:** Astro 7.0.6, static output (`build.format` "directory": `/privacy` is `dist/privacy/index.html`). Pages: `/` (gradient hero, links to Matrix and Bluesky), `/privacy` and `/imprint` (Markdown, own light layout), `/.well-known/security.txt` (`Expires` 2027-06-22), `/.well-known/matrix/{client,server}` (**Matrix federation depends on these**; planned to move to `vps-infra`, section 10).

**Hosting** (details in the private repo `vps-infra`): a Hetzner VPS in Helsinki; Caddy serves `dist/` as plain files, compresses (zstd, gzip), and sets HSTS, `nosniff`, `Referrer-Policy` and `X-Deploy-Version`; no access logs, error logs at most 7 days. A published GitHub release builds the site, uploads `dist/` into a folder of its own on the server and then switches the site to it in one step (`.github/workflows/deploy.yml`, since 2026-12-19): visitors see the old site or the new one, never half of each; the server keeps the last releases for going back. There is no CI on pushes.

Found while checking the live site (2026-12-19):

- `/privacy` answers **308 → `/privacy/`**: Caddy adds the slash to directories, so every footer link costs one extra round trip (section 5.6).
- Unknown paths get an **empty 404** (and the `Server: Caddy` header the site otherwise removes): there is no `404.html`, and Caddy isn't told to use one.
- **No Content Security Policy.** Not urgent while the site has no JavaScript; needed once it does (section 10).

**The privacy policy is outdated** (fixed with the first release of the new site, section 8):

- greenlit's address is `greenlit.girnghuber.dev`; it is `gotgreenlit.com` since 2026-12-14 (its policy: `https://gotgreenlit.com/privacy`).
- It doesn't mention the server backups (Hetzner, daily, last 7 kept, since 2026-12-13).
- Matrix server logs: "up to 30 days". Bringing them to 7 days like the VPS is open in `vps-infra`; the policy must say what is true at release.
- Anything the new site keeps in the browser (section 8) isn't in it yet.

## 4. Content and pages

First release (owner, 2026-12-19). Every page has its own URL, `<title>` (`Privacy · girnghuber.dev`) and one `<h1>` naming the page's content (not the site name).

| Path | Command | Content |
|------|---------|---------|
| `/` | `home` | Welcome: who I am in two or three lines, what's here, how the terminal works (but that also lives in the always-visible hint, so deep links don't need this page) |
| `/projects/` | `projects` | greenlit (`gotgreenlit.com`, one paragraph: what it is, what I learned), this website (public repo). The server setup (`vps-infra`) is **not mentioned on the site** for now (owner, 2026-12-19); whether it goes public is discussed later |
| `/contact/` | `contact` | Matrix (`@brokkolii:girnghuber.dev`, chat client), Bluesky, email |
| `/help/` | `help` | Every command with one line each; generated from the command list (5.4) |
| `/security/` | `security` | Human-readable security contact; links `security.txt` |
| `/privacy/` | `privacy` | Privacy policy, rewritten (section 8) |
| `/imprint/` | `imprint` | Imprint |
| `/404` | – | "command not found" style page with the same navigation |

Content that is text (privacy, imprint, security, projects) lives in Markdown (Astro content collections): one source per language, rendered into the terminal layout. The light Markdown layout goes away: legal pages look like the rest. Texts are written **together** (owner, 2026-12-19): drafts and rewording in each content step, the owner has the last word.

### 4.1 Languages

**Built for several languages from the start** (owner, 2026-12-19: greenlit added it too late). English and German. Proposal:

- **URLs:** English at the root as today (`/`, `/privacy/`), German under `/de/` with the **same slugs** (`/de/privacy/`; owner, 2026-12-19: one set of paths, the language is only in the content). Astro's i18n routing, `prefixDefaultLocale: false`; `site` is set so absolute URLs can be built. The other language's page is always the same path with or without `/de`.
- **Route files** (since step 5, 2026-12-20): **one route file per language** (owner, 2026-12-20: `src/pages/privacy.astro` and `src/pages/de/privacy.astro`, as Astro's guides do it, rather than one `[...lang]` file building both). Both are three lines that render one shared page component from `src/views/` with `lang="en"` or `lang="de"`, so a page's markup lives once; Markdown pages get their language from the folder (`Astro.currentLocale`). `src/layouts/BaseLayout.astro` sets `<html lang>`, the alternates and the language link for every page.
- **Pages not yet translated** are listed in `src/i18n/english-only.json` (one list, read by the layout and by `scripts/check-dist.mjs`): they get no alternates and no language link, and German pages link to them with `hreflang="en"`. The list is empty by step 14.
- **No automatic redirect** by browser language: a static site can't do it without server rules, and it confuses crawlers and people who share links. Instead a **language link** on every page to the same page in the other language, and `<link rel="alternate" hreflang="…">` plus `x-default` (English) in the head. The link shows **"DE" / "EN"** (owner, 2026-12-20), in the target language's `lang`, with `aria-label="DE, Deutsch"` (or "EN, English"): screen readers would otherwise spell "DE" letter by letter, and the label must contain the visible "DE" as a word, so voice control ("click DE") finds it (WCAG 2.5.3; axe's `label-content-name-mismatch` failed the first try, `aria-label="Deutsch"`).
- **`lang` on `<html>`** per page; anything in the other language inside a page gets its own `lang`.
- **Every UI text in a dictionary per language** (`src/i18n/en.ts`, `de.ts`; looked up with `t(lang, key)` from `src/i18n/index.ts`): labels, hint, skip link, status messages, nav, footer, 404, command descriptions. No text in components. **A key missing in either language fails the build** with its name (checked when the dictionaries load, since type checking only comes in step 8). `scripts/check-dist.mjs` fails if a page exists in one language only (unless listed as English-only), if `<html lang>` doesn't match the path, or if alternates or the language link are missing or point elsewhere (since step 5).
- **Content per language:** `src/content/<collection>/en/…`, `…/de/…`.
- **Commands** stay English in both languages (it's a terminal), with German aliases (`hilfe`, `impressum`, `datenschutz`, `projekte`, `kontakt`); descriptions and answers in the page's language. A page command leads to the page **in the current language**; `lang de` / `lang en` (aliases `deutsch`, `english`) switch.
- **Legal pages in both languages.** **The English version is binding** (owner, 2026-12-19); the German pages say they are a translation and link the English one.
- Dates and numbers through `Intl` with the page's language.
- **German is in the first release** (owner, 2026-12-19), every page, legal ones included.

## 5. Architecture

### 5.1 One static page per path

Astro renders every path to its own HTML file at build time (SSG, not SSR). A visitor arriving at `/privacy/` from anywhere gets the privacy policy in the first response, fully readable without JavaScript.

### 5.2 Page layout and DOM order

Every page has the same frame. DOM order = reading order = visual order (top to bottom):

1. `<header>`: the site name as a link home (not an `<h1>`); an optional ASCII logo is decorative (`aria-hidden`).
2. `<main>`: the page's `<h1>` and content. This is the "terminal output". It scrolls on its own and starts at the top.
3. The **command line**: a `<form>` with a labelled `<input>`, a permanent one-line hint ("Type a command and press Enter. Try `help`."), tied to the input with `aria-describedby`, and a status line for short answers (`role="status"`).
4. `<nav aria-label="Pages">`: real links to every page command. On small screens folded into a menu (owner, 2026-12-19): `<details>`/`<summary>`, so it works without JavaScript; open on wide screens. The footer's legal links are **never** inside the menu.
5. `<footer>`: Imprint · Privacy · Security, always visible.

A deep link therefore always shows where you are (`<h1>`), what to do (hint), where you can go (nav) and the legal links, independent of the welcome text.

### 5.3 What a command does (the core decision)

The chat planned an in-place swap: fetch the next page's content, replace `<main>`, `pushState`, move focus, announce. That is the biggest piece of JavaScript and the place accessibility breaks most easily. Three ways:

- **A. A command navigates.** `privacy` + Enter does what clicking the Privacy link does: a normal page load. Pages are a few KB and served compressed from close by, so it feels instant. The browser keeps back/forward, scroll position, focus reset and screen reader announcement correct for free; nothing to get wrong. Cost: the input is empty on the new page (command history needs `sessionStorage`), and command output can't "type" itself in, because what arrives is a page, which the plan says not to animate anyway.
- **B. In-place swap** (the chat's plan): `fetch` the target page, take its `<main>` with `DOMParser`, replace ours, update `<title>`, `pushState`, `popstate` re-renders from the URL, focus the new `<h1>` (`tabindex="-1"`), scroll to top. Feels most like a terminal and allows a typing effect. Cost: about 1–2 KB of code that must handle back/forward, failed fetches (fall back to a normal load), focus, and announcements, all tested. Fetching whole pages instead of Astro "partials" (the chat's recommendation): partials add a second URL per page that crawlers can find, and the whole page is only a little bigger.
- **C. Astro's `<ClientRouter />`** (view transitions): does B for us, including a route announcer, `transition:persist` could keep the command line. Cost: several KB of Astro's script and less control over what happens; for one small site more than we need.

**Decided: A first** (owner, 2026-12-19), as its own step, and live with it. B stays in the ideas list: if the page loads feel wrong, B can be added later without changing any page, since it only changes what the script does with a command. Local commands (5.4) answer in place either way.

**Without JavaScript** the command line is a plain `<form action="/help/" method="get">`: Enter leads to the help page, which lists every page as a link. Nothing breaks, nothing is hidden.

### 5.4 One command list

One TypeScript module (`src/commands.ts`) lists every command: name, aliases, one-line description, and either a path (page command) or a handler (local command). It is used at build time for the nav and the help page, and in the browser to run what's typed, so the four can never disagree.

- **Page commands:** `home`, `projects`, `contact`, `help`, `security`, `privacy`, `imprint`.
- **Local commands** (answer in the status line, no navigation): `clear` (empties the status and the input), `history`, `crt on|off` (6.3), later games, easter eggs.
- **Matching:** case-insensitive, trimmed; a leading `/` is allowed (`/help` works too); aliases such as `impressum`, `datenschutz`, `ls` → `help`, `cd projects` → `projects` are cheap and fun.
- **Unknown command:** status line "command not found: foo. Try `help`." (announced politely, never an alert).

### 5.5 Script rules

- One small script file, loaded as a module (deferred by nature), never inline (section 10). Pages are complete before it runs; it only adds behaviour.
- If the script fails, nothing is lost: links, nav and footer still work, Enter goes to `/help/`.
- No framework, no dependencies at runtime.

### 5.6 URLs and trailing slashes

Caddy redirects `/privacy` to `/privacy/`. Two ways out:

- **Link with the slash** (`trailingSlash: "always"` in Astro, links written as `/privacy/`). No server change. URLs show a slash.
- `build.format: "file"` (`privacy.html`) plus `try_files {path}.html` in Caddy: URLs without a slash, but a `vps-infra` change.

**Decided:** links with the slash (owner, 2026-12-19). Old links without it keep working through the redirect. Since step 4: `trailingSlash: "always"` (the dev server then answers only `/privacy/`, like the live server after its redirect, so a missing slash shows while working), and `scripts/check-dist.mjs` fails on an internal link without it (files such as `/favicon.svg` excepted).

## 6. Look: terminal and CRT

### 6.1 Layout

A flex column, `height: 100dvh` (handles phone address bars and on-screen keyboards better than `position: fixed`): header, `<main>` (`flex: 1; min-height: 0; overflow-y: auto`), command line, nav, footer. The command line stays at the bottom without any positioning; output reads from the top. The **only** absolutely positioned element is the decorative overlay (scanlines, glow): `inset: 0`, `pointer-events: none`, `aria-hidden`. The bezel itself is a `border-image` on the frame, not a positioned element.

Open point for the CSS step: a page scrolling inside `<main>` instead of the whole document has costs (`Space`/`PageDown` only scroll it once it has focus; some mobile browsers don't hide their address bar). Make `<main>` focusable (`tabindex="0"`, labelled) if it scrolls, or let the document scroll and keep the command line `position: sticky` at the bottom. Decide with a prototype.

### 6.2 The CRT bezel

- **One SVG**, sliced by `border-image` (corners stay, edges stretch), **without `fill`** (the middle is the screen). Transparency for rounded inner corners and a soft inner shadow. Exported clean (user units, no Inkscape metadata, run through SVGO), target under 3 KB.
- **Thickness by screen size:** `border-width: clamp(…)`; on phones thin or none, the screen space matters more than the effect.
- Content stays inside the glass with padding; focus rings stay visible on the bezel's edge.

### 6.3 Effects

- Static by default: a faint scanline overlay and a soft glow, both decorative.
- Anything that moves (flicker, rolling line, blinking cursor) only inside `@media (prefers-reduced-motion: no-preference)`. No flicker faster than three times a second, ever (WCAG 2.3.1).
- **Text stays crisp:** no blur or colour fringing on text; glow only on decoration.
- **Contrast is measured through the overlays**, at the darkest point (vignette corners), not on the plain colours.
- **The browser's settings decide** (owner, 2026-12-19): `prefers-reduced-motion: reduce` turns off everything that moves. Proposed as well: `prefers-contrast: more` drops scanlines and glow, `prefers-reduced-transparency: reduce` drops the overlay. - **A switch on top, remembered in `localStorage`** (owner, 2026-12-19): `crt off` / `crt on`. Without it, a switch would reset on every page load (5.3 A). Named in the privacy policy (8). The script can only read the setting after the page is shown (no inline scripts, section 10), so: **everything that moves starts only when the script has confirmed it's allowed** (class on `<html>`, and never with reduced motion); static effects show without JavaScript and may flash for a moment before the script removes them for someone who switched them off. Whether there's also a visible button: decided in the step that builds it.

### 6.4 Colours and type

- Tokens in two layers, as in greenlit: a palette (`--green-400`, …) used only in `tokens.css`, and meanings (`--color-text`, `--color-accent`, `--color-focus`, …) used everywhere else. A second phosphor (amber) would then only change the mapping.
- Dark only. Phosphor colour: **green** (owner, 2026-12-19). Every pairing checked for 4.5:1 (text) and 3:1 (focus ring, borders); the numbers are written down here, as greenlit does.
- **Since step 6 (2026-12-20):** `src/styles/tokens.css` (palette, meanings, type, spacing) and `src/styles/base.css` (reset, plain elements, focus ring, selection, `.visually-hidden`), loaded by `BaseLayout`; the old light `markdown.css` is gone. **The shade is provisional** (owner, 2026-12-20: "choose something for now", decided again once the site can be seen): soft phosphor green chosen over a vivid classic `#33ff66` (tiring for long texts such as the privacy policy) and a pale `#b4f0c2` (barely green). Base size `1rem` (the browser's setting decides, nothing fixed in pixels), line height 1.6, lines at most 72 characters; also provisional.
- **Contrast, checked on every `npm run check`** by `scripts/check-contrast.mjs` (reads `tokens.css`, resolves the meanings to colours, fails below the minimum; owner, 2026-12-20). Measured 2026-12-20:

  | Pair | Colours | Ratio |
  |------|---------|-------|
  | text on background | `#7ee69a` on `#0a0f0b` | 12.6:1 |
  | text on surface | on `#111a13` | 11.6:1 |
  | muted text on background / surface | `#4e9a63` | 5.6:1 / 5.2:1 |
  | link on background / surface | `#9dffb5` | 16.0:1 / 14.7:1 |
  | link hover on background | `#c9ffd6` | 17.3:1 |
  | error on background | `#ff8f80` | 8.7:1 |
  | selected text | `#0a0f0b` on `#7ee69a` | 12.6:1 |
  | focus ring on background / surface (needs 3:1) | `#d4ff4f` | 16.8:1 / 15.4:1 |

  `--color-border` (`#1c3a25`) is decorative and not checked; a border that identifies a control (the command line's input, step 7) gets its own token with 3:1. Links are underlined in running text, so they don't rely on colour alone.
- System monospace stack (`ui-monospace, "Cascadia Code", "Source Code Pro", Menlo, Consolas, "DejaVu Sans Mono", monospace`), no web font. Long words and URLs wrap (`overflow-wrap: anywhere`), so 320 px works.
- BEM class names, mobile first, no comments in served files (greenlit rules; section 10).

### 6.5 Typing animation

Only for text a command produces **in place** (local commands now; page content only if 5.3 B is built). Never for what a page load brings. Line by line, not character by character (so HTML stays whole), the full text is in the DOM and announced once from the start, skipped with reduced motion, and the next command finishes it instantly. **Recommendation:** leave it for a later step; it only matters once B exists.

## 7. Accessibility

Target **WCAG 2.2 AA**; checked by automated tests on every push (section 11) and by the owner with a screen reader now and then.

- **Structure:** `lang` per page (4.1); landmarks `header`, `main`, `nav`, `footer`; one `<h1>` per page (the content's heading), a sensible heading outline; a skip link "Skip to command line" as the first focusable element (it's last in the DOM).
- **Command line:** a real `<label>` (visible as the prompt, e.g. `guest@girnghuber.dev:~$`, or visually hidden "Command" with the prompt drawn decoratively, decided with the layout); the hint tied by `aria-describedby`; **never** `aria-hidden`; `autocomplete="off"`, `autocapitalize="off"`, `spellcheck="false"`, `enterkeyhint="go"`.
- **No autofocus.** It would make screen readers skip the page's content and open the keyboard on phones. Instead, idea for later: typing a letter while nothing is focused moves focus to the command line (needs care with screen reader keys; measured by tests before it's kept).
- **Keyboard:** Enter runs; ↑/↓ walk the command history; Esc clears; Tab always leaves the input (Tab is never used for completion); visible focus ring everywhere.
- **Announcements:** the status line (`role="status"`) for short answers only. `<main>` is not a live region: with approach A the browser announces the new page; with B, focus moves to the new `<h1>` (the chat's `role="log"` was for an append-only transcript, which this isn't).
- **Decoration hidden:** ASCII art, the prompt glyphs, cursor, bezel and overlay are `aria-hidden` or CSS; prompt characters come from CSS (`::before`), so they aren't copied with selected text.
- **Touch and zoom:** targets at least 24×24 px (44 px where a thumb hits: nav links); 320 px wide and 200 % zoom without sideways scrolling.
- **Autocomplete (later):** if built, the WAI-ARIA APG "editable combobox with list autocomplete" pattern exactly (focus stays in the input, `aria-activedescendant`, Esc closes); ghost text is decoration only. Not in the first release: the nav and `help` already show every command.

## 8. Legal and privacy

Not legal advice; the operator is in Germany (imprint duty: § 5 DDG; GDPR).

- **Imprint and privacy are linked in the footer of every page**, as normal links to normal pages, readable without JavaScript and without knowing any command. The commands `imprint`/`privacy` (and the German aliases) are an extra. Both pages exist in English and German (4.1).
- **One source:** the Markdown files; no second copy of legal text anywhere.
- **Privacy policy, rewritten for the first release** (with the owner; the facts checked again at release):
  - greenlit at `gotgreenlit.com`, its own policy linked.
  - Website: no cookies, no analytics, no third-party requests (no fonts, CDNs or embeds; Bluesky and Matrix are plain links), no access logs, error logs at most 7 days.
  - Browser storage, if any step adds it: command history in `sessionStorage` (gone when the tab closes), the CRT switch in `localStorage` (6.3); stays on the device, never sent. Storing what a user asked for counts as strictly necessary (§ 25 (2) TDDDG), so no consent banner; it still gets named.
  - Server backups: Hetzner, daily, 7 kept; what they contain (error logs at most).
  - Matrix: log retention as it is at release; backups; federation; identity server (unchanged).
  - DNS by deSEC (already updated), Hetzner (already), transfers, rights, contact. New "last updated" date.
- **Imprint:** unchanged content, new layout.

## 9. Performance budgets

Proposed, checked by a script on `dist/` in CI:

| What | Budget (compressed) |
|------|---------------------|
| One page's HTML | 14 KB (fits the first round trip) |
| All JavaScript | 5 KB |
| All CSS | 6 KB |
| Bezel SVG | 3 KB |
| Each icon (`.ico`) | 4 KB |
| Fonts, third-party requests | none |

Pages render without waiting for the script.

**Checked since step 4 (2026-12-19)** by `scripts/check-dist.mjs` in `npm run check`, measured with gzip (Caddy sends zstd or gzip; close enough), printing the sizes each run. Known exception until the new look: the old `favicon.ico` (200 KB, 192×256, 16 KB compressed), which browsers fetch on every first visit; redone in step 6 or 7 (owner, 2026-12-19). The favicon SVG was cleaned of Inkscape's editor data and comment (2.9 → 1.3 KB, renders pixel-identical).

## 10. Security and headers

The site is static, so headers come from Caddy, i.e. from `vps-infra` (changes there by pull request, by the owner; this repo only describes what the site needs).

- **Content Security Policy**, proposed: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`. That means **no inline scripts, styles or `style=""`** in built pages. Astro 7 inlines small stylesheets (`build.inlineStylesheets`) and, separately, scripts under Vite's 4 KB asset limit (`vite.build.assetsInlineLimit`), so both are switched off in `astro.config.mjs` (tested 2026-12-19: with both set, nothing stays inline). `scripts/check-dist.mjs` fails on inline `<script>` (data blocks such as `type="application/json"` excepted: they never run), `<style>`, `style=""`, `on…=` handlers and `javascript:` URLs (since step 4). Alternative to check in Astro 7: its own CSP support (hashes in a `<meta>` tag); a header from Caddy is simpler and also covers `frame-ancestors`, which a `<meta>` CSP can't.
- **404:** an Astro `404.astro`, and in Caddy `handle_errors` serving `/404.html` (also fixes the leaked `Server` header).
- **Caching (optional):** files under `/_astro/` have hashed names and could be served `immutable` for a year.
- **`security.txt`:** renew `Expires` yearly; a test fails a month before (greenlit's rule). A `/security/` page for humans.
- **`.well-known/matrix/*`:** served by the server itself since 2026-12-19 (`vps-infra`, its next infra release), so a website deploy can't break them; the copies in `public/` are then no longer used. They stay until that's live and checked, then they can leave this repo (owner's call).
- **No comments in served files** (greenlit's rule, owner 2026-12-14 there): explanations belong in this document. Astro keeps HTML comments, so `scripts/check-dist.mjs` checks HTML, SVG, CSS, JS and `.txt` (`#` comments are valid in `security.txt`, still not wanted: one rule; owner, 2026-12-19). Since step 4.

## 11. Quality and tests

**Light until the first release** (owner, 2026-12-19): while nothing is live yet, nothing can break, and the full suite costs too much time while building new things. Until `v3.0.0`: Chromium only, axe-core on every page, the build checks below, and tests for the commands. **Since step 3 (2026-12-19):** `npm test` (Playwright, Chromium) opens every `index.html` in `dist/` at 320 and 1280 px and fails on axe findings (WCAG 2.0–2.2 A and AA tags), sideways scrolling, and console errors; about 2 s for three pages. Kept out of `npm run check` so that stays at about a second; CI runs it as a parallel job. **Before the first release** the full set below is built and from then on runs on every push. Tools are decided in the step that adds them.

The full set:

- **Playwright** in Chromium, Firefox and WebKit, against the built site (`astro preview` or a small static server with the CSP header set, so CSP errors show up):
  - **axe-core** on every page, at 320 px and desktop width;
  - **keyboard:** skip link, Tab order, Enter runs a command, ↑ history, Tab leaves the input;
  - **without JavaScript:** every page readable, nav and footer work, Enter leads to `/help/`;
  - **commands:** every page command lands on its page in the current language; unknown command shows the status message; aliases; `lang`;
  - **languages:** every page in both languages, language link and `hreflang` point to the matching page, no missing dictionary key;
  - no console errors, no CSP violations;
  - accessibility-tree snapshots, approved on change (greenlit's way).
- **Build checks:** HTML validation (`html-validate` with its recommended and accessibility rules, on every built page; since step 2, 2026-12-19), internal links resolve, budgets (9), no inline script/style, no comments, `security.txt` expiry, Matrix files.
- **CI:** `ci.yml` on every push, any branch (since step 2): `npm run check`, the same command as locally, so both mean the same. Deploy stays on published releases; it runs the same checks before uploading from step 25 on (owner, 2026-12-19). WebKit on Fedora needs Playwright's Docker image (as in greenlit's README).

## 12. Working agreements (from greenlit)

In `CLAUDE.md` since 2026-12-19 (step 1), which holds the current wording. In short:

- **This document is the source of truth.** Every decision gets a reason and a date; the owner decides.
- **The step list** (`todo-r1.md`, steps to the first release `v3.0.0`, phases with a "done when"), written together from this document (2026-12-19). Ideas without a step go to `ideas.md`. **Decisions are explained**, Astro and front-end ones included (owner, 2026-12-19).
- **Talk before building:** open questions first, then an outline, then code after the owner's go. **Stop after each step** for review.
- **Never on `main`:** one worktree per step under `.claude/worktrees/` (owner, 2026-12-19: ready for several sessions at once), each on its own branch; merged only after the owner approved (rebase on `main` first). **No pull requests** (owner, 2026-12-19): after approval the branch is merged into `main` locally and pushed.
- Every step brings its tests and updates this document.
- **`vps-infra` and greenlit are only read** from this repo's sessions; changes the site needs there (headers, 404) are written down for the owner, who makes them in a `vps-infra` pull request.
- **Releases:** a published GitHub release (`v3.0.0` for the new site; the live site reports `v2.0.1`, which is the `vps-infra` release) deploys. The first release of the new site carries the new privacy policy.
- Public repo: nothing private (server internals, secrets, private addresses) in commits or docs.

## 13. Rough phases (input for the step list, not the list itself)

0. **Housekeeping:** `CLAUDE.md`; CI with build + HTML validation; light test setup (Playwright in Chromium + axe, section 11) on the current pages.
1. **Frame without JavaScript:** languages (4.1: routing, dictionaries, language link), tokens, layout (5.2, 6.1), the command list module, nav, footer, help page generated from it, trailing slashes, legal pages moved into the new layout, `404.astro`. Fully usable with JavaScript off.
2. **Content:** home, projects (greenlit), contact, security page; privacy policy rewritten.
3. **The command line:** the script (5.3 A), aliases, unknown command, history, skip link; CSP-safe build.
4. **CRT look:** bezel SVG, overlay, effects with reduced motion, contrast measured.
5. **Server side** (owner, `vps-infra`): CSP, `handle_errors` for 404, optional caching.
6. **Release `v3.0.0`:** the full test set (section 11) built and green, screen reader check by the owner, budgets, privacy facts checked again.

Later: `ideas.md`.

## 14. What became of the chat's ideas

| Idea | Here |
|------|------|
| Static per route, terminal as enhancement | **Kept** (5.1) |
| Persistent frame: hint, nav, footer on every page | **Kept** (5.2) |
| Legal pages as real pages, visible footer links, commands only extra | **Kept** (8) |
| One command registry for nav, help, autocomplete, parsing | **Kept** (5.4) |
| No typing animation on page content; only on command output | **Kept** (6.5), postponed |
| `border-image` SVG bezel, flex layout, absolute only for the overlay | **Kept** (6) |
| `<h1>` = the page's content heading | **Kept**; the chat listed it as both "chrome" and content: it's content |
| In-place swap with `pushState` | **Postponed**: plain navigation first (5.3) |
| Astro partials for fetching content | **Dropped**: whole pages, if B is built at all (5.3) |
| `role="log"` + `aria-live` on the output | **Dropped** (the chat already retracted it): status line only (7) |
| Autofocus on the input | **Dropped** (7) |
| Autocomplete as ARIA combobox | **Later** (7) |
| CRT toggle in `localStorage` | **Kept**, on top of the browser's settings; moving effects only after the script confirms (6.3) |
| "Accessible version" link / subdomain | **Dropped** (the chat already did) |
| `/impressum`, `/datenschutz` as paths | **Changed**: English paths as today (`/imprint/`, `/privacy/`), German pages under `/de/` (4.1), German words as command aliases |

## 15. Open questions

Decided 2026-12-19 (owner): this document replaces the chat summary; the earlier redesign attempt (bezel draft, old home copy) was discarded to start fresh; pages as in 4; `vps-infra` not on the site (4); plain navigation first (5.3); light tests until the first release (11).

Decided 2026-12-19 (owner), second round: English and German, built in from the start (4.1); nav folded into a menu on phones (5.2); no remembered CRT switch, the browser's settings decide (6.3); green (6.4); texts written together (4).

Decided 2026-12-19 (owner), third round: same slugs under `/de/`; English legal text binding; German in the first release (4.1).

Decided 2026-12-19 (owner): the CRT switch is remembered in `localStorage` (6.3).

1. **Making `vps-infra` public:** later, after a careful look at what's in it.
