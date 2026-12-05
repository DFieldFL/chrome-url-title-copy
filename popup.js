let toastTimer;

function showToast(message = 'Copied!') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  // Restart the timer so an earlier click can't hide this toast early.
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 1500);
}

function showError(message) {
  const err = document.getElementById('error-msg');
  err.textContent = message;
  err.hidden = false;
  document.querySelectorAll('.copy-btn').forEach((btn) => { btn.disabled = true; });
}

async function doCopy(format, title, url) {
  const templates = await getTemplates();
  const plainText = formatPlainText(format, templates, title, url);

  const htmlLink = buildHtmlLink(title, url);

  await navigator.clipboard.write([
    new ClipboardItem({
      'text/html':  new Blob([htmlLink],  { type: 'text/html'  }),
      'text/plain': new Blob([plainText], { type: 'text/plain' })
    })
  ]);
  showToast('Copied!');
}

document.addEventListener('DOMContentLoaded', async () => {
  // Settings link
  document.getElementById('settings-link').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });

  // Get active tab
  let tab;
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!activeTab) {
      showError('No active tab found.');
      return;
    }
    tab = activeTab;
  } catch (err) {
    showError('Failed to get tab info.');
    return;
  }

  const title = tab.title || '';
  const url = tab.url || '';

  document.getElementById('field-title').value = title;
  document.getElementById('field-url').value = url;

  // Wire up buttons: each one's data-format names the format it copies.
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await doCopy(btn.dataset.format, title, url);
      } catch (err) {
        showToast('Cannot copy on this page.');
      }
    });
  });
});
