# URL & Title Copier

A lightweight Chromium extension that copies the current page title and URL to your clipboard in multiple formats with rich-text support so messaging apps like Slack, Teams, and Gmail paste a real clickable hyperlink instead of raw text.

**100% local. No network calls. No data collection.**

---

## Features

- **Rich-text paste** — all formats write an HTML anchor (`<a>`) to the clipboard alongside the plain-text fallback, so pasting into Slack/Teams/Gmail/Notion renders a clickable linked title automatically
- **Three copy formats** with customisable templates:
  - **Plain** — `Page Title — https://example.com`
  - **Markdown** — `[Page Title](https://example.com)`
  - **HTML** — `<a href="https://example.com">Page Title</a>`
- **Toolbar popup** — click the extension icon to see the title & URL and copy in one click
- **Keyboard shortcuts** — copy without opening the popup
- **Settings page** — edit the template for each format, and see your shortcuts with a link to change them
- **Light & dark mode** support

---

## Keyboard Shortcuts

| Action | Mac | Windows / Linux |
|---|---|---|
| Copy as Plain Text | `Ctrl+Shift+C` | `Alt+Shift+C` |
| Copy as Markdown | `Ctrl+Shift+M` | `Alt+Shift+M` |
| Copy as HTML | `Ctrl+Shift+H` | `Alt+Shift+H` |

> Shortcuts can be remapped at `chrome://extensions/shortcuts`.

---

## Installation (local / unpacked)

1. Clone or download this repository
2. Open Chrome and go to `chrome://extensions`
3. Enable **Developer mode** (toggle, top-right)
4. Click **Load unpacked** and select the project folder
5. The extension icon appears in the toolbar — pin it for easy access

No build step or `npm install` required. All files are plain HTML / CSS / JS.

---

## Releasing

1. Bump `version` in `manifest.json` and merge to `main`
2. On an up-to-date `main`, run `./package.sh` to build `url-title-copier-<version>.zip`
3. Upload the zip in the [Chrome Web Store developer dashboard](https://chrome.google.com/webstore/devconsole) and submit for review
4. Tag the release on GitHub (tags are the bare version, e.g. `1.2.0`) and attach the zip

---

## File Structure

```
/
├── manifest.json     # MV3 manifest — permissions, commands, icons
├── shared.js         # Default templates and helpers used by the worker, popup and settings
├── background.js     # Service worker — keyboard shortcuts, clipboard writes
├── offscreen.html/js # Hidden document that performs the clipboard write for shortcuts
├── popup.html/js/css # Toolbar popup UI
├── options.html/js/css  # Settings page
├── icons/            # 16 × 16, 48 × 48, 128 × 128 PNG icons
├── package.sh        # Builds the Chrome Web Store zip from HEAD
├── test/             # Tests for shared.js (`node --test`, run in CI)
├── docs/             # Developer docs (how copying works)
└── AGENTS.md         # Notes for AI coding assistants (CLAUDE.md imports it)
```

---

## Permissions

| Permission | Why |
|---|---|
| `activeTab` | Read the title & URL of the active tab on demand |
| `clipboardWrite` | Write to the system clipboard |
| `offscreen` | Run a hidden document that can write the clipboard for keyboard shortcuts regardless of what has focus (e.g. the address bar) |
| `storage` | Persist custom templates via `chrome.storage.sync` |

All processing is local. The extension makes no external network requests.

---

## Customising Templates

Open the settings page via the ⚙️ icon in the popup (or `chrome://extensions` → *Details* → *Extension options*).

Each format has an editable template using two placeholders:

| Placeholder | Value |
|---|---|
| `{title}` | The page title |
| `{url}` | The full page URL |

Values are escaped for each format, so page titles can't break the output:

| Format | Escaping |
|---|---|
| Plain | None |
| Markdown | `[`, `]` and `\` in the title are backslash-escaped; `(`, `)` and spaces in the URL are percent-encoded |
| HTML | The title and URL are HTML-escaped (`&`, `<`, `>`, `"`) |

Only the values are escaped, not your template.

Changes are saved to `chrome.storage.sync` and roam with your Chrome profile.
