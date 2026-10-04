// ============================================================
// YouTube Power Tools - Recommendation Cleaner
// ============================================================

const RECOMMENDATION_STORAGE_KEY = 'recommendationCleanerEnabled';

let recommendationCleanerEnabled = true;
let recommendationCleanTimer = null;

// ============================================================
// LOGGER
// ============================================================

function recommendationLog(...args) {
  window.youtubePowerToolsLogger?.log(...args);
}

function recommendationWarn(...args) {
  window.youtubePowerToolsLogger?.warn(...args);
}

function recommendationError(...args) {
  window.youtubePowerToolsLogger?.error(...args);
}

// ============================================================
// SETTINGS
// ============================================================

async function loadRecommendationSettings() {
  try {
    const result = await chrome.storage.local.get(RECOMMENDATION_STORAGE_KEY);

    recommendationCleanerEnabled = result[RECOMMENDATION_STORAGE_KEY] !== false;

    recommendationLog(
      `🎯 Recommendation Cleaner: ${
        recommendationCleanerEnabled ? 'ON' : 'OFF'
      }`,
    );
  } catch (error) {
    recommendationError(
      '❌ Failed to load Recommendation Cleaner settings:',
      error,
    );
  }
}

async function setRecommendationCleanerEnabled(enabled) {
  recommendationCleanerEnabled = Boolean(enabled);

  try {
    await chrome.storage.local.set({
      [RECOMMENDATION_STORAGE_KEY]: recommendationCleanerEnabled,
    });

    if (!recommendationCleanerEnabled) {
      restoreRecommendations();
    } else {
      scheduleRecommendationClean();
    }

    recommendationLog(
      `🎯 Recommendation Cleaner ${
        recommendationCleanerEnabled ? 'enabled' : 'disabled'
      }`,
    );
  } catch (error) {
    recommendationError(
      '❌ Failed to save Recommendation Cleaner setting:',
      error,
    );
  }
}

function isRecommendationCleanerEnabled() {
  return recommendationCleanerEnabled;
}

// ============================================================
// PAGE DETECTION
// ============================================================

function isHomePage() {
  return window.location.pathname === '/' || window.location.pathname === '';
}

function isWatchPage() {
  return window.location.pathname === '/watch';
}

// ============================================================
// RECOMMENDATION DETECTION
// ============================================================

function findRecommendationContainers() {
  const containers = [];

  // ------------------------------------------
  // WATCH PAGE
  // ------------------------------------------

  if (isWatchPage()) {
    // Right-side recommendation column
    const secondaryResults = document.querySelector(
      'ytd-watch-next-secondary-results-renderer',
    );

    if (secondaryResults) {
      containers.push(secondaryResults);
    }

    // Additional recommendation sections
    const secondaryResultsContainers = document.querySelectorAll(
      'ytd-watch-next-secondary-results-renderer',
    );

    secondaryResultsContainers.forEach((element) => {
      if (!containers.includes(element)) {
        containers.push(element);
      }
    });

    return containers;
  }

  // ------------------------------------------
  // HOME PAGE
  // ------------------------------------------

  if (isHomePage()) {
    // IMPORTANT:
    // Do NOT hide ytd-rich-item-renderer here.
    //
    // Those are the main Home feed videos.
    return containers;
  }

  // ------------------------------------------
  // OTHER PAGES
  // ------------------------------------------

  return containers;
}

// ============================================================
// HIDE
// ============================================================

function hideRecommendation(element) {
  if (!element) {
    return;
  }

  if (element.dataset.yptRecommendationHidden === 'true') {
    return;
  }

  element.dataset.yptRecommendationHidden = 'true';
  element.style.display = 'none';

  recommendationLog('🧹 Recommendation hidden:', element.tagName);
}

// ============================================================
// CLEAN
// ============================================================

function cleanRecommendations() {
  if (!recommendationCleanerEnabled) {
    return;
  }

  const containers = findRecommendationContainers();

  if (containers.length === 0) {
    return;
  }

  containers.forEach((container) => {
    hideRecommendation(container);
  });
}

// ============================================================
// RESTORE
// ============================================================

function restoreRecommendations() {
  const hidden = document.querySelectorAll(
    '[data-ypt-recommendation-hidden="true"]',
  );

  hidden.forEach((element) => {
    element.style.display = '';

    delete element.dataset.yptRecommendationHidden;
  });

  if (hidden.length > 0) {
    recommendationLog(`♻️ Restored ${hidden.length} recommendation section(s)`);
  }
}

// ============================================================
// SCHEDULE
// ============================================================

function scheduleRecommendationClean() {
  if (recommendationCleanTimer) {
    clearTimeout(recommendationCleanTimer);
  }

  recommendationCleanTimer = setTimeout(() => {
    recommendationCleanTimer = null;

    cleanRecommendations();
  }, 300);
}

// ============================================================
// MUTATION OBSERVER
// ============================================================

const recommendationObserver = new MutationObserver(() => {
  scheduleRecommendationClean();
});

function startRecommendationObserver() {
  recommendationObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  recommendationLog('👀 Recommendation Cleaner observer started');
}

// ============================================================
// NAVIGATION
// ============================================================

let lastRecommendationUrl = window.location.href;

function handleRecommendationNavigation() {
  const currentUrl = window.location.href;

  if (currentUrl === lastRecommendationUrl) {
    return;
  }

  lastRecommendationUrl = currentUrl;

  recommendationLog('🔄 Recommendation navigation detected:', currentUrl);

  // Restore old page elements first.
  restoreRecommendations();

  // Then clean the new page.
  scheduleRecommendationClean();
}

function patchRecommendationNavigation() {
  const originalPushState = history.pushState;

  history.pushState = function (...args) {
    const result = originalPushState.apply(this, args);

    setTimeout(handleRecommendationNavigation, 50);

    return result;
  };

  const originalReplaceState = history.replaceState;

  history.replaceState = function (...args) {
    const result = originalReplaceState.apply(this, args);

    setTimeout(handleRecommendationNavigation, 50);

    return result;
  };

  window.addEventListener('popstate', () => {
    setTimeout(handleRecommendationNavigation, 50);
  });

  window.addEventListener('yt-navigate-finish', () => {
    setTimeout(handleRecommendationNavigation, 50);
  });

  recommendationLog('🧭 Recommendation navigation hooks installed');
}

// ============================================================
// STORAGE CHANGES
// ============================================================

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || !changes[RECOMMENDATION_STORAGE_KEY]) {
    return;
  }

  recommendationCleanerEnabled =
    changes[RECOMMENDATION_STORAGE_KEY].newValue !== false;

  recommendationLog(
    `🎯 Recommendation Cleaner changed: ${
      recommendationCleanerEnabled ? 'ON' : 'OFF'
    }`,
  );

  if (!recommendationCleanerEnabled) {
    restoreRecommendations();
  } else {
    scheduleRecommendationClean();
  }
});

// ============================================================
// PUBLIC API
// ============================================================

window.youtubePowerTools = {
  ...(window.youtubePowerTools || {}),

  setRecommendationCleanerEnabled,
  isRecommendationCleanerEnabled,

  cleanRecommendations,
  restoreRecommendations,
};

// ============================================================
// STARTUP
// ============================================================

(async function initRecommendationCleaner() {
  await loadRecommendationSettings();

  patchRecommendationNavigation();

  startRecommendationObserver();

  setTimeout(() => {
    cleanRecommendations();
  }, 500);

  recommendationLog('🎯 YouTube Power Tools - Recommendation Cleaner loaded');
})();
