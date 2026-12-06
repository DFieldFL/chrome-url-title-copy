# How copying works

Every copy writes two clipboard flavours:

- **`text/html`**: always `<a href="url">title</a>` (`buildHtmlLink`), so Slack, Teams, Gmail and similar paste a clickable link.
- **`text/plain`**: the chosen format's template, filled in by `formatPlainText`, for apps that only take plain text.

Both come from `shared.js`, so the popup and the shortcuts produce identical output.

## Two clipboard paths

**Popup** (`popup.js`): the popup is a focused page, so it uses `navigator.clipboard.write()` with a `ClipboardItem` holding both flavours.

**Keyboard shortcuts** (`background.js` → `offscreen.js`): the service worker has no DOM or clipboard access, and the page may not have focus (for example when the cursor is in the address bar). So:

1. `background.js` gets the command, reads the active tab and builds both flavours.
2. It creates `offscreen.html` (reason `CLIPBOARD`) if one isn't open, and sends it a `write-clipboard` message.
3. `offscreen.js` uses `document.execCommand('copy')`, which is allowed in an offscreen document, and sets both flavours in the `copy` event.

The async Clipboard API can't be used there because it refuses to write from an unfocused document.

## Templates

Templates live in `chrome.storage.sync` (`plainTemplate`, `markdownTemplate`, `htmlTemplate`), with defaults in `DEFAULTS` in `shared.js`. `{title}` and `{url}` are filled in one pass. Only the values are escaped, per format:

- Plain: none.
- Markdown: `[`, `]` and `\` in the title are backslash-escaped; `(`, `)` and spaces in the URL are percent-encoded.
- HTML: `&`, `<`, `>` and `"` are escaped in both.

## Gotchas

- The service worker uses `lastFocusedWindow`, not `currentWindow`: a service worker has no window of its own.
- `shared.js` must stay a classic script. The tests load it into a `vm` context with a stub `chrome`.
- Shortcuts can be remapped by the user at `chrome://extensions/shortcuts`; the suggested keys in `manifest.json` only apply on first install.
