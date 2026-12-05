importScripts('shared.js');

let creatingOffscreenDocument;

async function ensureOffscreenDocument() {
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [chrome.runtime.getURL('offscreen.html')]
  });
  if (existingContexts.length > 0) return;

  if (!creatingOffscreenDocument) {
    creatingOffscreenDocument = chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['CLIPBOARD'],
      justification: 'Write the title/URL hyperlink to the clipboard from a keyboard shortcut regardless of which element currently has focus (e.g. the address bar).'
    });
  }
  await creatingOffscreenDocument;
  creatingOffscreenDocument = null;
}

async function copyToClipboard(htmlContent, plainText) {
  await ensureOffscreenDocument();
  const response = await chrome.runtime.sendMessage({ type: 'write-clipboard', html: htmlContent, plain: plainText });
  if (!response?.ok) {
    throw new Error('Offscreen clipboard write failed.');
  }
}

// Keyboard command names (manifest.json) to the formats formatPlainText takes.
const COMMAND_FORMATS = {
  'copy-plain': 'plain',
  'copy-markdown': 'markdown',
  'copy-html': 'html'
};

async function handleCopy(command, tab) {
  const format = COMMAND_FORMATS[command];
  if (!format) {
    console.error('Unknown command:', command);
    return;
  }

  if (!tab) {
    const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    tab = activeTab;
  }

  if (!tab) return;

  const templates = await getTemplates();
  const title = tab.title || '';
  const url   = tab.url   || '';

  const htmlLink = buildHtmlLink(title, url);

  // Plain-text flavour: format-specific string controlled by the user's templates.
  const plainText = formatPlainText(format, templates, title, url);

  try {
    await copyToClipboard(htmlLink, plainText);
  } catch (err) {
    console.error('Copy failed:', err.message);
  }
}

chrome.commands.onCommand.addListener(async (command) => {
  try {
    // Use lastFocusedWindow rather than currentWindow — service workers have no
    // window context, so currentWindow is unreliable from the SW.
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (tab) {
      await handleCopy(command, tab);
    }
  } catch (err) {
    console.error('Command handler error:', err.message);
  }
});

