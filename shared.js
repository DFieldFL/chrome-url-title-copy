// Helpers shared by the service worker (background.js, via importScripts) and
// the popup and settings pages (via a <script> tag before their own script).

const DEFAULTS = {
  plainTemplate: '{title} — {url}',
  markdownTemplate: '[{title}]({url})',
  htmlTemplate: '<a href="{url}">{title}</a>'
};

// Fill every {title} and {url} in one pass. A replacer function, rather than a
// replacement string, keeps `$&`, `$'` and similar in a title or URL literal,
// and a single pass means a `{url}` inside the title isn't substituted again.
function applyTemplate(template, title, url) {
  return template.replace(/\{(title|url)\}/g, (_, key) => (key === 'title' ? title : url));
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Escape the characters that end or nest a Markdown link label.
function escapeMarkdownLabel(str) {
  return str.replace(/[\\[\]]/g, '\\$&');
}

// Percent-encode the characters that end or break a Markdown link target, such
// as the parentheses in Wikipedia's /wiki/Foo_(bar). Servers treat %28 and %29
// the same as ( and ) in practice, so the link still opens the same page.
function escapeMarkdownUrl(str) {
  return str.replace(/[() ]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

// The plain-text flavour for a format ('plain', 'markdown' or 'html'): the
// user's template, with the title and URL escaped for that format so a page
// title can't break the link or the markup.
function formatPlainText(format, templates, title, url) {
  switch (format) {
    case 'plain':
      return applyTemplate(templates.plain, title, url);
    case 'markdown':
      return applyTemplate(templates.markdown, escapeMarkdownLabel(title), escapeMarkdownUrl(url));
    case 'html':
      return applyTemplate(templates.html, escapeHtml(title), escapeHtml(url));
    default:
      return undefined;
  }
}

// The rich-text flavour written alongside every format: always an <a> anchor,
// so messaging apps (Slack, Teams, Gmail, etc.) render a clickable link on paste.
function buildHtmlLink(title, url) {
  return `<a href="${escapeHtml(url)}">${escapeHtml(title)}</a>`;
}

async function getTemplates() {
  try {
    const result = await chrome.storage.sync.get(['plainTemplate', 'markdownTemplate', 'htmlTemplate']);
    return {
      plain: result.plainTemplate || DEFAULTS.plainTemplate,
      markdown: result.markdownTemplate || DEFAULTS.markdownTemplate,
      html: result.htmlTemplate || DEFAULTS.htmlTemplate
    };
  } catch {
    return {
      plain: DEFAULTS.plainTemplate,
      markdown: DEFAULTS.markdownTemplate,
      html: DEFAULTS.htmlTemplate
    };
  }
}
