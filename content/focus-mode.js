// ============================================================
// YouTube Power Tools - Focus Mode
// Day 13
// ============================================================

const FOCUS_MODE_STORAGE_KEY = 'focusModeEnabled';

let focusModeEnabled = false;
let focusStyleElement = null;

// ============================================================
// LOGGER
// ============================================================

function focusLog(...args) {
  window.youtubePowerToolsLogger?.log(...args);
}

function focusWarn(...args) {
  window.youtubePowerToolsLogger?.warn(...args);
}

function focusError(...args) {
  window.youtubePowerToolsLogger?.error(...args);
}

// ============================================================
// LOAD SETTINGS
// ============================================================

async function loadFocusModeSettings() {
  try {
    const result = await chrome.storage.local.get(FOCUS_MODE_STORAGE_KEY);

    focusModeEnabled = result[FOCUS_MODE_STORAGE_KEY] === true;

    applyFocusMode();

    focusLog(`🎯 Focus Mode: ${focusModeEnabled ? 'ON' : 'OFF'}`);
  } catch (error) {
    focusError('❌ Failed to load Focus Mode settings:', error);
  }
}

// ============================================================
// ENABLE / DISABLE
// ============================================================

async function setFocusModeEnabled(enabled) {
  focusModeEnabled = Boolean(enabled);

  try {
    await chrome.storage.local.set({
      [FOCUS_MODE_STORAGE_KEY]: focusModeEnabled,
    });

    applyFocusMode();

    focusLog(`🎯 Focus Mode ${focusModeEnabled ? 'enabled' : 'disabled'}`);
  } catch (error) {
    focusError('❌ Failed to save Focus Mode setting:', error);
  }
}

// ============================================================
// GETTER
// ============================================================

function isFocusModeEnabled() {
  return focusModeEnabled;
}

// ============================================================
// PAGE DETECTION
// ============================================================

function isWatchPage() {
  return window.location.pathname === '/watch';
}

function isHomePage() {
  return window.location.pathname === '/' || window.location.pathname === '';
}

// ============================================================
// FOCUS MODE CSS
// ============================================================

function createFocusStyle() {
  if (focusStyleElement) {
    return;
  }

  focusStyleElement = document.createElement('style');

  focusStyleElement.id = 'ypt-focus-mode-style';

  focusStyleElement.textContent = `
    /* YouTube Power Tools - Focus Mode */
    /* WATCH PAGE ONLY */

    body.ypt-focus-mode
      .ypt-watch-focus
      #secondary {
      display: none !important;
    }

    body.ypt-focus-mode
      #secondary {
      display: none !important;
    }

    body.ypt-focus-mode
      ytd-watch-next-secondary-results-renderer {
      display: none !important;
    }

    /* MAIN VIDEO AREA */

    body.ypt-focus-mode
      #primary {
      width: 100% !important;
      max-width: 100% !important;
    }

    body.ypt-focus-mode
      #primary-inner {
      width: 100% !important;
      max-width: 100% !important;
    }

    body.ypt-focus-mode
      #player-theater-container {
      width: 100% !important;
    }

    /* HIDE COMMENTS */

    body.ypt-focus-mode
      ytd-comments {
      display: none !important;
    }

    body.ypt-focus-mode
      #related {
      display: none !important;
    }

    /* KEEP VIDEO */

    body.ypt-focus-mode
      #movie_player {
      display: block !important;
    }

    body.ypt-focus-mode
      .html5-video-container {
      display: block !important;
    }

    /* KEEP YPT CONTROLS */

    body.ypt-focus-mode
      #ypt-control-bar,

    body.ypt-focus-mode
      .ypt-control-bar {
      display: flex !important;
    }
  `;

  document.head.appendChild(focusStyleElement);
}

// ============================================================
// APPLY FOCUS MODE
// ============================================================

function applyFocusMode() {
  if (!document.body) {
    return;
  }

  createFocusStyle();

  const watchPage = isWatchPage();

  /*
   * Focus Mode is designed for
   * distraction-free watching.
   *
   * On Home page we don't hide
   * the main feed because doing
   * so can create a blank screen.
   */

  if (focusModeEnabled && watchPage) {
    document.body.classList.add('ypt-focus-mode');

    document.body.classList.add('ypt-watch-focus');

    focusLog('🎯 Focus Mode applied: WATCH PAGE');
  } else {
    document.body.classList.remove('ypt-focus-mode');

    document.body.classList.remove('ypt-watch-focus');

    if (focusModeEnabled) {
      focusLog('🎯 Focus Mode active, but page is not a video');
    } else {
      focusLog('🎯 Focus Mode applied: OFF');
    }
  }
}

// ============================================================
// DISABLE FOCUS MODE
// ============================================================

function disableFocusMode() {
  if (!document.body) {
    return;
  }

  document.body.classList.remove('ypt-focus-mode');

  document.body.classList.remove('ypt-watch-focus');
}

// ============================================================
// SPA NAVIGATION
// ============================================================

let lastFocusUrl = window.location.href;

function handleFocusNavigation() {
  const currentUrl = window.location.href;

  if (currentUrl === lastFocusUrl) {
    return;
  }

  lastFocusUrl = currentUrl;

  focusLog('🔄 Focus Mode navigation detected:', currentUrl);

  /*
   * Wait for YouTube to finish
   * rendering the new page.
   */

  setTimeout(() => {
    applyFocusMode();
  }, 150);
}

// ============================================================
// NAVIGATION HOOKS
// ============================================================

function patchFocusNavigation() {
  const originalPushState = history.pushState;

  history.pushState = function (...args) {
    const result = originalPushState.apply(this, args);

    setTimeout(handleFocusNavigation, 50);

    return result;
  };

  const originalReplaceState = history.replaceState;

  history.replaceState = function (...args) {
    const result = originalReplaceState.apply(this, args);

    setTimeout(handleFocusNavigation, 50);

    return result;
  };

  window.addEventListener('popstate', () => {
    setTimeout(handleFocusNavigation, 50);
  });

  window.addEventListener('yt-navigate-finish', () => {
    setTimeout(handleFocusNavigation, 50);
  });

  focusLog('🧭 Focus Mode navigation hooks installed');
}

// ============================================================
// STORAGE CHANGES
// ============================================================

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || !changes[FOCUS_MODE_STORAGE_KEY]) {
    return;
  }

  focusModeEnabled = changes[FOCUS_MODE_STORAGE_KEY].newValue === true;

  applyFocusMode();

  focusLog(`🎯 Focus Mode changed: ${focusModeEnabled ? 'ON' : 'OFF'}`);
});

// ============================================================
// PUBLIC API
// ============================================================

window.youtubePowerTools = {
  ...(window.youtubePowerTools || {}),

  setFocusModeEnabled,
  isFocusModeEnabled,
  applyFocusMode,
  disableFocusMode,
};

// ============================================================
// INITIALIZE
// ============================================================

(async function initFocusMode() {
  await loadFocusModeSettings();

  patchFocusNavigation();

  focusLog('🎯 YouTube Power Tools - Focus Mode loaded');
})();
