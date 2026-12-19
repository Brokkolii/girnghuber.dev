# Ideas

Everything the site might do one day: one list, no order. Each idea is talked through before it's built. The first release's steps are in `todo-r1.md`; the reasons behind the ideas are in `design-document.md` (section numbers in brackets).

- **In-place page swap** (5.3 B): a command fetches the next page and swaps `<main>` instead of loading the page; `pushState`, focus on the new `<h1>`, fallback to a normal load. Only if plain navigation feels wrong.
- **Typing animation** for command output (6.5): line by line, announced once, skipped with reduced motion, finished by the next command. Mostly useful together with the in-place swap.
- **Autocomplete** for the command line (7): the WAI-ARIA "editable combobox with list autocomplete" pattern, exactly; ghost text only as decoration.
- **Games and easter eggs** as local commands.
- **"Type anywhere":** typing a letter while nothing is focused moves focus to the command line (7). Careful with screen reader keys; keep only if tests show it doesn't get in the way.
- **Amber colour scheme** (6.4): a second mapping of the tokens.
- **Matrix `.well-known` files served by `vps-infra`** (10): planned by the owner, so a website deploy can't break federation. Check back when it happens: do the files leave this repo, does this repo need a test meanwhile.
- **`vps-infra` public**, or a public write-up of the server setup for the projects page (owner, 2026-12-19: not on the site for now; to discuss after a careful look at what's in the repo).
- **Long caching for `/_astro/`** (10): hashed file names, so `immutable` for a year. Unless it's done in step 20.
