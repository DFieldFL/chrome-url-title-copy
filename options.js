function showStatus(message, type = 'success') {
  const el = document.getElementById('status-msg');
  el.textContent = message;
  el.className = 'status-msg ' + type;
  el.hidden = false;
  setTimeout(() => {
    el.hidden = true;
  }, 2500);
}

// Storage key -> template field id. The keys match DEFAULTS in shared.js.
const FIELDS = {
  plainTemplate: 'plain-template',
  markdownTemplate: 'markdown-template',
  htmlTemplate: 'html-template'
};

function setFields(values) {
  for (const [key, id] of Object.entries(FIELDS)) {
    document.getElementById(id).value = values[key];
  }
}

function readFields() {
  return Object.fromEntries(
    Object.entries(FIELDS).map(([key, id]) => [key, document.getElementById(id).value.trim()])
  );
}

async function loadSettings() {
  let stored = {};
  try {
    stored = await chrome.storage.sync.get(Object.keys(FIELDS));
  } catch {
    // Fall back to the defaults below
  }
  setFields(Object.fromEntries(Object.keys(FIELDS).map((key) => [key, stored[key] || DEFAULTS[key]])));
}

async function loadShortcuts() {
  try {
    const commands = await chrome.commands.getAll();
    for (const cmd of commands) {
      const el = document.getElementById('shortcut-' + cmd.name);
      if (!el) continue;
      el.textContent = cmd.shortcut || 'Not set';
    }
  } catch {
    // Non-fatal — leave the placeholder dashes in place
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  await Promise.all([loadSettings(), loadShortcuts()]);

  // Shortcuts link — chrome:// URLs can't be opened via <a>, need tabs API
  document.getElementById('shortcuts-link').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  });

  // Save
  document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = readFields();

    if (Object.values(values).some((value) => !value)) {
      showStatus('Templates cannot be empty.', 'error');
      return;
    }

    try {
      await chrome.storage.sync.set(values);
      showStatus('Settings saved!', 'success');
    } catch (err) {
      showStatus('Failed to save: ' + err.message, 'error');
    }
  });

  // Reset
  document.getElementById('btn-reset').addEventListener('click', async () => {
    setFields(DEFAULTS);

    try {
      await chrome.storage.sync.set({ ...DEFAULTS });
      showStatus('Reset to defaults!', 'success');
    } catch (err) {
      showStatus('Failed to reset: ' + err.message, 'error');
    }
  });
});
