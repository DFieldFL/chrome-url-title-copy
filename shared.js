// Helpers shared by the service worker (background.js, via importScripts) and
// the popup and settings pages (via a <script> tag before their own script).

const DEFAULTS = {
  plainTemplate: '{title} — {url}',
  markdownTemplate: '[{title}]({url})',
  htmlTemplate: '<a href="{url}">{title}</a>'
};

function applyTemplate(template, title, url) {
  return template.replace('{title}', title).replace('{url}', url);
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// The rich-text flavour written alongside every format: always an <a> anchor,
// so messaging apps (Slack, Teams, Gmail, etc.) render a clickable link on paste.
function buildHtmlLink(title, url) {
  return `<a href="${url}">${escapeHtml(title)}</a>`;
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
