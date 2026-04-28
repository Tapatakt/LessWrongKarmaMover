(async function () {
  'use strict';

  const LOG_PREFIX = '[LessWrongKarmaMover]';

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  let showReadonlyKarma = false;
  const karmaCache = new WeakMap();

  async function loadSetting() {
    try {
      const res = await chrome.storage.local.get(['mode', 'showReadonlyKarma']);
      if (typeof res.showReadonlyKarma === 'boolean') {
        showReadonlyKarma = res.showReadonlyKarma;
      } else if (res.mode === 'c') {
        showReadonlyKarma = true;
      } else {
        showReadonlyKarma = false;
      }
    } catch (e) {
      console.error(LOG_PREFIX, 'storage read failed', e);
    }
  }

  await loadSetting();

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.showReadonlyKarma) {
        showReadonlyKarma = changes.showReadonlyKarma.newValue;
        processAllComments();
      }
    });
  } catch (e) {
    console.warn(LOG_PREFIX, 'storage.onChanged not available', e);
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  function findBottomBar(root) {
    const node = root.closest('.comments-node');
    if (!node) return null;
    return node.querySelector('.CommentBottom-bottom');
  }

  function shouldSkip(root) {
    if (root.closest('.CommentFrame-isSingleLine')) return true;
    return !findBottomBar(root);
  }

  function getOrCreateContainer(bottomBar) {
    const parent = bottomBar.parentElement;
    if (!parent) return null;
    let container = parent.querySelector(':scope > .lw-signals-bottom');
    if (!container) {
      container = document.createElement('div');
      container.className = 'lw-signals-bottom';
      parent.insertBefore(container, bottomBar);
    }
    return container;
  }

  function clearContainer(container) {
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
  }

  // Search broadly for the vote widget
  function findVoteWidget(root) {
    const meta = root.querySelector('.CommentsItemMeta-root');
    if (meta) {
      const w = meta.querySelector('.NamesAttachedReactionsVoteOnComment-root');
      if (w) return { widget: w };
    }
    const w = root.querySelector('.NamesAttachedReactionsVoteOnComment-root');
    if (w) return { widget: w };
    const node = root.closest('.comments-node');
    if (node) {
      const w2 = node.querySelector('.NamesAttachedReactionsVoteOnComment-root');
      if (w2) return { widget: w2 };
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // Mode implementations
  // ---------------------------------------------------------------------------

  // Default: move entire vote widget (karma + agreement) to bottom.
  function processMoveAll(root, bottom) {
    const found = findVoteWidget(root);
    if (!found) return false;
    const { widget } = found;
    const container = getOrCreateContainer(bottom);
    if (!container) return false;
    if (container.contains(widget)) return true;

    clearContainer(container);
    container.appendChild(widget);
    return true;
  }

  // Read-only karma at top, full voting panel at bottom.
  function processReadonlyKarma(root, bottom) {
    const found = findVoteWidget(root);
    if (!found) {
      console.log(LOG_PREFIX, 'readonly mode: no vote widget found');
      return false;
    }
    const { widget } = found;

    const overall = widget.querySelector('.OverallVoteAxis-overallSection');
    const container = getOrCreateContainer(bottom);
    if (!container) return false;

    // Cache the current karma score so we can display it read-only at top
    if (overall) {
      const scoreEl = overall.querySelector('.OverallVoteAxis-voteScore');
      if (scoreEl) {
        karmaCache.set(root, scoreEl.textContent);
      }
    }

    // Ensure read-only karma exists in the meta bar.
    const meta = root.querySelector('.CommentsItemMeta-root');
    if (meta) {
      let readOnly = meta.querySelector('.lw-readonly-karma');
      if (!readOnly) {
        readOnly = document.createElement('span');
        readOnly.className = 'lw-readonly-karma';
        const collapse = meta.querySelector('.CommentsItemMeta-collapse');
        if (collapse && collapse.nextSibling) {
          meta.insertBefore(readOnly, collapse.nextSibling);
        } else {
          meta.appendChild(readOnly);
        }
        console.log(LOG_PREFIX, 'readonly mode: created read-only karma');
      }
      const cached = karmaCache.get(root);
      if (cached && readOnly.textContent !== cached) {
        readOnly.textContent = cached;
      }
    } else {
      console.log(LOG_PREFIX, 'readonly mode: .CommentsItemMeta-root not found');
    }

    if (container.contains(widget)) return true;

    clearContainer(container);
    container.appendChild(widget);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Core processing
  // ---------------------------------------------------------------------------

  function processComment(root) {
    if (shouldSkip(root)) return false;

    const bottom = findBottomBar(root);
    if (!bottom) return false;

    if (showReadonlyKarma) {
      return processReadonlyKarma(root, bottom);
    } else {
      return processMoveAll(root, bottom);
    }
  }

  function processAllComments() {
    const roots = document.querySelectorAll('.CommentsItem-root');
    let processed = 0;
    for (const root of roots) {
      if (processComment(root)) processed++;
    }
    if (processed > 0 || roots.length > 0) {
      console.log(LOG_PREFIX, 'scanned', roots.length, '-> moved', processed, '(readonly:', showReadonlyKarma + ')');
    }
  }

  // ---------------------------------------------------------------------------
  // Scheduling
  // ---------------------------------------------------------------------------

  function start() {
    console.log(LOG_PREFIX, 'starting (readonly:', showReadonlyKarma + ')');
    processAllComments();
  }

  if (document.readyState === 'complete') {
    setTimeout(start, 2000);
  } else {
    window.addEventListener('load', () => setTimeout(start, 2000));
  }

  setInterval(processAllComments, 3000);

  let debounceTimer;
  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(processAllComments, 300);
  });

  observer.observe(document.body, { childList: true, subtree: true });
})();
