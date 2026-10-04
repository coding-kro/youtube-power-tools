// ============================================================
// YouTube Power Tools - Shorts Cleaner
// Day 11
// ============================================================

const SHORTS_STORAGE_KEY = 'shortsCleanerEnabled';

let shortsCleanerEnabled = true;
let shortsCleanTimer = null;
let searchFilterRetryTimer = null;
let lastShortsUrl = window.location.href;
let lastSearchFilterState = null;

// null  = filter state not known yet
// true  = Shorts filter selected
// false = Shorts filter not selected
let currentShortsFilterState = null;

// ============================================================
// LOGGER
// ============================================================

function shortsLog(...args) {
  window.youtubePowerToolsLogger?.log(...args);
}

function shortsWarn(...args) {
  window.youtubePowerToolsLogger?.warn(...args);
}

function shortsError(...args) {
  window.youtubePowerToolsLogger?.error(...args);
}

// ============================================================
// SETTINGS
// ============================================================

async function loadShortsCleanerSettings() {
  try {
    const result = await chrome.storage.local.get(SHORTS_STORAGE_KEY);

    shortsCleanerEnabled = result[SHORTS_STORAGE_KEY] !== false;

    shortsLog(`🧹 Shorts Cleaner: ${shortsCleanerEnabled ? 'ON' : 'OFF'}`);
  } catch (error) {
    shortsError('❌ Failed to load Shorts Cleaner settings:', error);
  }
}

async function setShortsCleanerEnabled(enabled) {
  shortsCleanerEnabled = Boolean(enabled);

  try {
    await chrome.storage.local.set({
      [SHORTS_STORAGE_KEY]: shortsCleanerEnabled,
    });

    shortsLog(
      `🧹 Shorts Cleaner ${shortsCleanerEnabled ? 'enabled' : 'disabled'}`,
    );

    if (!shortsCleanerEnabled) {
      restoreHiddenShorts();
    } else {
      scheduleShortsClean();
    }
  } catch (error) {
    shortsError('❌ Failed to save Shorts Cleaner setting:', error);
  }
}

function isShortsCleanerEnabled() {
  return shortsCleanerEnabled;
}

// ============================================================
// PAGE DETECTION
// ============================================================

function isShortsPage() {
  return window.location.pathname.startsWith('/shorts/');
}

function isSearchPage() {
  return window.location.pathname === '/results';
}

function isShortsUrl(url) {
  try {
    const parsedUrl = new URL(url, window.location.origin);

    return parsedUrl.pathname.startsWith('/shorts/');
  } catch (error) {
    return false;
  }
}

function isShortsLink(element) {
  if (!element || element.tagName !== 'A') {
    return false;
  }

  const href = element.getAttribute('href');

  if (!href) {
    return false;
  }

  return isShortsUrl(href);
}

// ============================================================
// SEARCH FILTER DETECTION
// ============================================================

function getExactText(element) {
  if (!element) {
    return '';
  }

  return element.textContent?.replace(/\s+/g, ' ').trim().toLowerCase() || '';
}

function findShortsFilterCandidates() {
  if (!isSearchPage()) {
    return [];
  }

  const selectors = [
    // Current YouTube chip UI
    'yt-chip-cloud-chip-renderer',
    'yt-chip-cloud-chip-renderer button',
    'button[role="tab"]',

    // Newer button-based chip UI
    '.ytChipShapeButtonReset',

    // Older search filter UI
    'tp-yt-paper-button',

    // Generic fallback
    '[role="tab"]',
  ];

  const elements = document.querySelectorAll(selectors.join(','));

  const candidates = [];

  for (const element of elements) {
    const text = getExactText(element);

    if (text !== 'shorts') {
      continue;
    }

    candidates.push(element);
  }

  return candidates;
}

function getFilterCandidateState(element) {
  if (!element) {
    return null;
  }

  // ------------------------------------------
  // Explicit selected attributes
  // ------------------------------------------

  if (
    element.getAttribute('aria-selected') === 'true' ||
    element.hasAttribute('selected')
  ) {
    return true;
  }

  if (element.getAttribute('aria-selected') === 'false') {
    return false;
  }

  // ------------------------------------------
  // aria-pressed
  // ------------------------------------------

  if (element.getAttribute('aria-pressed') === 'true') {
    return true;
  }

  if (element.getAttribute('aria-pressed') === 'false') {
    return false;
  }

  // ------------------------------------------
  // Inspect descendants
  // ------------------------------------------

  const selectedDescendant = element.querySelector(
    '[aria-selected="true"], [aria-pressed="true"], [selected]',
  );

  if (selectedDescendant) {
    return true;
  }

  const unselectedDescendant = element.querySelector(
    '[aria-selected="false"], [aria-pressed="false"]',
  );

  if (unselectedDescendant) {
    return false;
  }

  // ------------------------------------------
  // Current YouTube chip classes
  //
  // Known current UI:
  //
  // ytChipShapeInactive
  // ytChipShapeActive
  // ------------------------------------------

  const className =
    typeof element.className === 'string' ? element.className : '';

  if (className.includes('ytChipShapeActive')) {
    return true;
  }

  if (className.includes('ytChipShapeInactive')) {
    return false;
  }

  const activeDescendant = element.querySelector('.ytChipShapeActive');

  if (activeDescendant) {
    return true;
  }

  const inactiveDescendant = element.querySelector('.ytChipShapeInactive');

  if (inactiveDescendant) {
    return false;
  }

  return null;
}

function isShortsSearchFilter() {
  if (!isSearchPage()) {
    currentShortsFilterState = null;
    return false;
  }

  const candidates = findShortsFilterCandidates();

  if (candidates.length === 0) {
    currentShortsFilterState = null;

    shortsLog('⏳ Shorts filter UI not detected yet');

    return false;
  }

  let detectedState = null;

  for (const candidate of candidates) {
    const state = getFilterCandidateState(candidate);

    if (state === true) {
      detectedState = true;
      break;
    }

    if (state === false) {
      detectedState = false;
    }
  }

  currentShortsFilterState = detectedState;

  if (detectedState === true) {
    shortsLog('🟢 Shorts search filter ACTIVE');
  } else if (detectedState === false) {
    shortsLog('🔴 Shorts search filter NOT active');
  } else {
    shortsLog('⏳ Shorts filter state not resolved');
  }

  return detectedState === true;
}

// ============================================================
// SEARCH STATE
// ============================================================

function getShortsFilterState() {
  if (!isSearchPage()) {
    return null;
  }

  const candidates = findShortsFilterCandidates();

  if (candidates.length === 0) {
    return null;
  }

  let explicitFalse = false;

  for (const candidate of candidates) {
    const state = getFilterCandidateState(candidate);

    if (state === true) {
      return true;
    }

    if (state === false) {
      explicitFalse = true;
    }
  }

  if (explicitFalse) {
    return false;
  }

  return null;
}

function shouldCleanShorts() {
  if (!shortsCleanerEnabled) {
    return false;
  }

  // Never clean the actual Shorts player page.
  if (isShortsPage()) {
    return false;
  }

  // ------------------------------------------
  // Search page handling
  // ------------------------------------------

  if (isSearchPage()) {
    const filterState = getShortsFilterState();

    currentShortsFilterState = filterState;

    // Shorts filter selected:
    // NEVER hide Shorts.
    if (filterState === true) {
      return false;
    }

    // Filter state is not known yet:
    // DON'T touch the page.
    //
    // This is important because YouTube
    // renders search results asynchronously.
    if (filterState === null) {
      return false;
    }

    // Normal search:
    // hide Shorts.
    if (filterState === false) {
      return true;
    }
  }

  return true;
}

// ============================================================
// FIND SHORTS CONTAINER
// ============================================================

function findShortsContainer(link) {
  if (!link) {
    return null;
  }

  const selectors = [
    // Search result
    'ytd-video-renderer',

    // Home grid
    'ytd-rich-item-renderer',

    // Old grid
    'ytd-grid-video-renderer',

    // Shorts shelves
    'ytd-rich-shelf-renderer',

    'ytd-reel-shelf-renderer',

    // New grid/shelf containers
    'grid-shelf-view-model',

    // Rich section
    'ytd-rich-section-renderer',
  ];

  for (const selector of selectors) {
    const container = link.closest(selector);

    if (container) {
      return container;
    }
  }

  // ------------------------------------------
  // Safe fallback
  // ------------------------------------------

  let current = link;

  for (let i = 0; i < 6; i++) {
    current = current.parentElement;

    if (!current) {
      break;
    }

    // Don't accidentally hide the whole page.
    if (
      current.tagName === 'BODY' ||
      current.tagName === 'YTD-PAGE-MANAGER' ||
      current.tagName === 'YTD-BROWSE'
    ) {
      break;
    }

    const rect = current.getBoundingClientRect();

    if (rect.width > 150 && rect.height > 80) {
      return current;
    }
  }

  return link;
}

// ============================================================
// HIDE
// ============================================================

function hideShortsElement(element) {
  if (!element) {
    return;
  }

  if (element.dataset.yptShortsHidden === 'true') {
    return;
  }

  element.dataset.yptShortsHidden = 'true';

  element.style.display = 'none';
}

function hideShorts() {
  if (!shouldCleanShorts()) {
    return;
  }

  const links = document.querySelectorAll('a[href*="/shorts/"]');

  let hiddenCount = 0;

  links.forEach((link) => {
    const container = findShortsContainer(link);

    if (!container) {
      return;
    }

    if (container.dataset.yptShortsHidden === 'true') {
      return;
    }

    hideShortsElement(container);
    hiddenCount++;
  });

  if (hiddenCount > 0) {
    shortsLog(`🧹 Hidden ${hiddenCount} Shorts element(s)`);
  }
}

// ============================================================
// RESTORE
// ============================================================

function restoreHiddenShorts() {
  const hiddenElements = document.querySelectorAll(
    '[data-ypt-shorts-hidden="true"]',
  );

  if (hiddenElements.length === 0) {
    return;
  }

  hiddenElements.forEach((element) => {
    element.style.display = '';
    delete element.dataset.yptShortsHidden;
  });

  shortsLog(`♻️ Restored ${hiddenElements.length} Shorts element(s)`);
}

// ============================================================
// MAIN CLEANER
// ============================================================

function cleanShorts() {
  if (!shortsCleanerEnabled) {
    return;
  }

  // ------------------------------------------
  // Shorts page
  // ------------------------------------------

  if (isShortsPage()) {
    restoreHiddenShorts();

    shortsLog('🟢 Shorts page detected - cleaner skipped');

    return;
  }

  // ------------------------------------------
  // Search page
  // ------------------------------------------

  if (isSearchPage()) {
    const filterState = getShortsFilterState();

    // State not ready yet.
    if (filterState === null) {
      shortsLog('⏳ Waiting for YouTube search filter state...');

      return;
    }

    // Shorts filter selected.
    if (filterState === true) {
      restoreHiddenShorts();

      shortsLog('🟢 Shorts filter active - Shorts allowed');

      return;
    }
  }

  // ------------------------------------------
  // Normal cleaning
  // ------------------------------------------

  hideShorts();
}

// ============================================================
// SEARCH FILTER RETRY
// ============================================================

function retrySearchFilterDetection() {
  if (searchFilterRetryTimer) {
    clearInterval(searchFilterRetryTimer);
  }

  if (!isSearchPage()) {
    searchFilterRetryTimer = null;
    return;
  }

  let attempts = 0;
  const maxAttempts = 20;

  searchFilterRetryTimer = setInterval(() => {
    attempts++;

    if (!isSearchPage()) {
      clearInterval(searchFilterRetryTimer);

      searchFilterRetryTimer = null;
      return;
    }

    const state = getShortsFilterState();

    if (state !== null) {
      clearInterval(searchFilterRetryTimer);

      searchFilterRetryTimer = null;

      currentShortsFilterState = state;

      shortsLog(
        `✅ Search filter resolved: ${state ? 'SHORTS' : 'NORMAL SEARCH'}`,
      );

      cleanShorts();

      return;
    }

    if (attempts >= maxAttempts) {
      clearInterval(searchFilterRetryTimer);

      searchFilterRetryTimer = null;

      shortsWarn('⚠️ Could not resolve Shorts filter state');
    }
  }, 250);
}

// ============================================================
// SCHEDULE CLEAN
// ============================================================

function scheduleShortsClean() {
  if (shortsCleanTimer) {
    clearTimeout(shortsCleanTimer);
  }

  shortsCleanTimer = setTimeout(() => {
    shortsCleanTimer = null;

    if (isShortsPage()) {
      restoreHiddenShorts();
      return;
    }

    if (isSearchPage()) {
      retrySearchFilterDetection();
    }

    cleanShorts();
  }, 300);
}

// ============================================================
// MUTATION OBSERVER
// ============================================================

const shortsObserver = new MutationObserver(() => {
  scheduleShortsClean();
});

function startShortsObserver() {
  shortsObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  shortsLog('👀 Shorts Cleaner MutationObserver started');
}

// ============================================================
// NAVIGATION
// ============================================================

function handleYouTubeNavigation() {
  const currentUrl = window.location.href;

  if (currentUrl === lastShortsUrl) {
    return;
  }

  const oldUrl = lastShortsUrl;

  lastShortsUrl = currentUrl;

  shortsLog('🔄 Shorts navigation detected');

  shortsLog(`📍 Old URL: ${oldUrl}`);

  shortsLog(`📍 New URL: ${currentUrl}`);

  // Reset search state.
  currentShortsFilterState = null;

  lastSearchFilterState = null;

  if (searchFilterRetryTimer) {
    clearInterval(searchFilterRetryTimer);

    searchFilterRetryTimer = null;
  }

  // ------------------------------------------
  // Direct Shorts page
  // ------------------------------------------

  if (isShortsPage()) {
    restoreHiddenShorts();
    return;
  }

  // ------------------------------------------
  // Search page
  // ------------------------------------------

  if (isSearchPage()) {
    // IMPORTANT:
    // Don't immediately hide anything.
    //
    // YouTube needs time to render its
    // filter chips and search results.

    restoreHiddenShorts();

    retrySearchFilterDetection();
  }

  scheduleShortsClean();
}

// ============================================================
// HISTORY API HOOKS
// ============================================================

function patchHistoryNavigation() {
  const originalPushState = history.pushState;

  history.pushState = function (...args) {
    const result = originalPushState.apply(this, args);

    setTimeout(handleYouTubeNavigation, 50);

    return result;
  };

  const originalReplaceState = history.replaceState;

  history.replaceState = function (...args) {
    const result = originalReplaceState.apply(this, args);

    setTimeout(handleYouTubeNavigation, 50);

    return result;
  };

  window.addEventListener('popstate', () => {
    setTimeout(handleYouTubeNavigation, 50);
  });

  window.addEventListener('yt-navigate-finish', () => {
    setTimeout(handleYouTubeNavigation, 50);
  });

  shortsLog('🧭 Shorts navigation hooks installed');
}

// ============================================================
// STORAGE CHANGES
// ============================================================

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || !changes[SHORTS_STORAGE_KEY]) {
    return;
  }

  const newValue = changes[SHORTS_STORAGE_KEY].newValue;

  shortsCleanerEnabled = newValue !== false;

  shortsLog(
    `🧹 Shorts Cleaner changed: ${shortsCleanerEnabled ? 'ON' : 'OFF'}`,
  );

  if (!shortsCleanerEnabled) {
    restoreHiddenShorts();
  } else {
    scheduleShortsClean();
  }
});

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type !== 'YPT_SHORTS_CLEANER_CHANGED') {
    return;
  }

  shortsCleanerEnabled = Boolean(message.enabled);

  shortsLog(
    `🧹 Shorts Cleaner ${
      shortsCleanerEnabled ? 'enabled' : 'disabled'
    } from popup`,
  );

  if (!shortsCleanerEnabled) {
    restoreHiddenShorts();
  } else {
    scheduleShortsClean();
  }
});

// ============================================================
// PUBLIC API
// ============================================================

window.youtubePowerTools = {
  ...(window.youtubePowerTools || {}),

  setShortsCleanerEnabled,
  isShortsCleanerEnabled,

  cleanShorts,
  restoreHiddenShorts,

  isShortsPage,
  isSearchPage,
  isShortsSearchFilter,

  getShortsFilterState,
};

// ============================================================
// STARTUP
// ============================================================

(async function initShortsCleaner() {
  await loadShortsCleanerSettings();

  patchHistoryNavigation();
  startShortsObserver();

  setTimeout(() => {
    if (isShortsPage()) {
      restoreHiddenShorts();
      return;
    }

    if (isSearchPage()) {
      retrySearchFilterDetection();
    }

    cleanShorts();
  }, 500);

  shortsLog('🧹 YouTube Power Tools - Shorts Cleaner loaded');
})();
