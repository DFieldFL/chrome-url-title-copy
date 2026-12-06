# AGENTS.md

URL & Title Copier: a Chrome (Manifest V3) extension that copies the current page's title and URL as plain text, Markdown or HTML, always with a rich-text link alongside. Plain HTML, CSS and JS: no build step, no dependencies, no network calls.

## Commands

- `node --test`: runs `test/` (Node 22+). Run it before pushing.
- `./package.sh`: builds the Chrome Web Store zip from `HEAD`.
- To try it: `chrome://extensions` → Developer mode → Load unpacked → this folder. Reload the extension there after changes.

## Layout

- `manifest.json`: permissions, shortcuts (`commands`) and version.
- `shared.js`: templates, escaping and formatting, shared by every context. The only file with tests.
- `background.js` + `offscreen.html/js`: keyboard shortcuts.
- `popup.html/js/css`: toolbar popup. `options.html/js/css`: settings page.

How copying works, and why there are two clipboard paths: [docs/architecture.md](docs/architecture.md).

## Rules

- `shared.js` is a classic script that defines globals (loaded by `importScripts` and `<script>` tags), not a module. Keep it that way.
- Formatting logic goes in `shared.js` with tests in `test/shared.test.js`.
- Escape the title and URL for each format; never the user's template.
- No network requests, no analytics, and no new permissions without a clear need. Update the Permissions table in `README.md` if they change.
- Files that aren't part of the extension must be added to the exclude list in `package.sh`.

## Git and PRs

- Branch from `main`, push to `origin` and open a PR. No forks.
- Keep commit messages and PR descriptions short and concise.
- CI runs `node --test` and a Claude code review.
- Releases: see Releasing in `README.md`. Tags are the bare version, e.g. `1.2.0`.
