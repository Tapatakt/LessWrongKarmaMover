document.addEventListener('DOMContentLoaded', async () => {
  const checkbox = document.getElementById('readonlyKarma');

  // Migrate old string-based mode if present
  const { mode, showReadonlyKarma } = await chrome.storage.local.get(['mode', 'showReadonlyKarma']);
  if (typeof showReadonlyKarma === 'boolean') {
    checkbox.checked = showReadonlyKarma;
  } else if (mode === 'c') {
    checkbox.checked = true;
    await chrome.storage.local.set({ showReadonlyKarma: true });
    await chrome.storage.local.remove('mode');
  } else {
    checkbox.checked = false;
    await chrome.storage.local.set({ showReadonlyKarma: false });
    if (mode) await chrome.storage.local.remove('mode');
  }

  document.getElementById('save').addEventListener('click', async () => {
    const value = checkbox.checked;
    await chrome.storage.local.set({ showReadonlyKarma: value });
    await chrome.storage.local.remove('mode'); // clean up legacy key

    // Reload all LessWrong / AF tabs so content scripts start fresh
    const tabs = await chrome.tabs.query({
      url: [
        'https://www.lesswrong.com/*',
        'https://www.alignmentforum.org/*'
      ]
    });
    for (const tab of tabs) {
      chrome.tabs.reload(tab.id);
    }

    window.close();
  });
});
