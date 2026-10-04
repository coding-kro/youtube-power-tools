// ============================================================
// YouTube Power Tools - UI Controls
// Day 14
// ============================================================

const UI_CONTROLS_STORAGE_KEY = 'uiControlsSettings';

const DEFAULT_UI_SETTINGS = {
  hideComments: false,
  hideDescription: false,
  hideTranscript: false,
  hideLiveChat: false,
  hideVideoDetails: false,
};

let uiControlsSettings = {
  ...DEFAULT_UI_SETTINGS,
};

let uiCleanTimer = null;

// ============================================================
// LOGGER
// ============================================================

function uiControlsLog(...args) {
  window.youtubePowerToolsLogger?.log(...args);
}

function uiControlsWarn(...args) {
  window.youtubePowerToolsLogger?.warn(...args);
}

function uiControlsError(...args) {
  window.youtubePowerToolsLogger?.error(...args);
}

// ============================================================
// LOAD SETTINGS
// ============================================================

async function loadUIControlsSettings() {
  try {
    const result = await chrome.storage.local.get(UI_CONTROLS_STORAGE_KEY);

    uiControlsSettings = {
      ...DEFAULT_UI_SETTINGS,
      ...(result[UI_CONTROLS_STORAGE_KEY] || {}),
    };

    uiControlsLog('💬 UI Controls settings loaded:', uiControlsSettings);
  } catch (error) {
    uiControlsError('❌ Failed to load UI Controls settings:', error);
  }
}

// ============================================================
// SAVE SETTINGS
// ============================================================

async function saveUIControlsSettings() {
  try {
    await chrome.storage.local.set({
      [UI_CONTROLS_STORAGE_KEY]: uiControlsSettings,
    });

    uiControlsLog('💾 UI Controls settings saved:', uiControlsSettings);
  } catch (error) {
    uiControlsError('❌ Failed to save UI Controls settings:', error);
  }
}

// ============================================================
// SETTING UPDATE
// ============================================================

async function setUIControl(control, enabled) {
  if (!Object.prototype.hasOwnProperty.call(DEFAULT_UI_SETTINGS, control)) {
    uiControlsWarn(`⚠️ Unknown UI control: ${control}`);

    return;
  }

  uiControlsSettings[control] = Boolean(enabled);

  await saveUIControlsSettings();

  applyUIControls();
}

// ============================================================
// GET SETTINGS
// ============================================================

function getUIControlsSettings() {
  return {
    ...uiControlsSettings,
  };
}

// ============================================================
// WATCH PAGE
// ============================================================

function isWatchPage() {
  return window.location.pathname === '/watch';
}

// ============================================================
// HIDE ELEMENT
// ============================================================

function hideUIElement(element) {
  if (!element) {
    return;
  }

  if (element.dataset.yptUIHidden === 'true') {
    return;
  }

  element.dataset.yptUIHidden = 'true';
  element.style.display = 'none';
}

// ============================================================
// RESTORE ELEMENT
// ============================================================

function restoreUIElement(element) {
  if (!element) {
    return;
  }

  if (element.dataset.yptUIHidden !== 'true') {
    return;
  }

  element.style.display = '';

  delete element.dataset.yptUIHidden;
}

// ============================================================
// RESTORE EVERYTHING
// ============================================================

function restoreAllUIControls() {
  const hiddenElements = document.querySelectorAll(
    '[data-ypt-ui-hidden="true"]',
  );

  hiddenElements.forEach(restoreUIElement);
}

// ============================================================
// COMMENTS
// ============================================================

function handleComments() {
  const elements = document.querySelectorAll('ytd-comments#comments');

  elements.forEach((element) => {
    if (uiControlsSettings.hideComments) {
      hideUIElement(element);
    } else {
      restoreUIElement(element);
    }
  });
}

// ============================================================
// DESCRIPTION
// ============================================================

function handleDescription() {
  const selectors = [
    'ytd-watch-metadata #description',
    '#description-inline-expander',
    'ytd-video-description-transcript-section-renderer',
  ];

  const elements = document.querySelectorAll(selectors.join(','));

  elements.forEach((element) => {
    if (uiControlsSettings.hideDescription) {
      hideUIElement(element);
    } else {
      restoreUIElement(element);
    }
  });
}

// ============================================================
// TRANSCRIPT
// ============================================================

function handleTranscript() {
  const selectors = [
    'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-searchable-transcript"]',
    'ytd-transcript-renderer',
    '#engagement-panel-searchable-transcript',
  ];

  const elements = document.querySelectorAll(selectors.join(','));

  elements.forEach((element) => {
    if (uiControlsSettings.hideTranscript) {
      hideUIElement(element);
    } else {
      restoreUIElement(element);
    }
  });
}

// ============================================================
// LIVE CHAT
// ============================================================

function handleLiveChat() {
  const selectors = ['ytd-live-chat-frame', '#chat'];

  const elements = document.querySelectorAll(selectors.join(','));

  elements.forEach((element) => {
    if (uiControlsSettings.hideLiveChat) {
      hideUIElement(element);
    } else {
      restoreUIElement(element);
    }
  });
}

// ============================================================
// VIDEO DETAILS
// ============================================================

function handleVideoDetails() {
  const selectors = ['ytd-watch-metadata', '#above-the-fold'];

  const elements = document.querySelectorAll(selectors.join(','));

  elements.forEach((element) => {
    if (uiControlsSettings.hideVideoDetails) {
      hideUIElement(element);
    } else {
      restoreUIElement(element);
    }
  });
}

// ============================================================
// APPLY CONTROLS
// ============================================================

function applyUIControls() {
  if (!isWatchPage()) {
    restoreAllUIControls();
    return;
  }

  handleComments();
  handleDescription();
  handleTranscript();
  handleLiveChat();
  handleVideoDetails();
}

// ============================================================
// SCHEDULE
// ============================================================

function scheduleUIControls() {
  if (uiCleanTimer) {
    clearTimeout(uiCleanTimer);
  }

  uiCleanTimer = setTimeout(() => {
    uiCleanTimer = null;

    applyUIControls();
  }, 200);
}

// ============================================================
// MUTATION OBSERVER
// ============================================================

const uiControlsObserver = new MutationObserver(() => {
  scheduleUIControls();
});

function startUIControlsObserver() {
  uiControlsObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  uiControlsLog('👀 UI Controls MutationObserver started');
}

// ============================================================
// SPA NAVIGATION
// ============================================================

let lastUIControlsUrl = window.location.href;

function handleUIControlsNavigation() {
  const currentUrl = window.location.href;

  if (currentUrl === lastUIControlsUrl) {
    return;
  }

  lastUIControlsUrl = currentUrl;

  uiControlsLog('🔄 UI Controls navigation:', currentUrl);

  restoreAllUIControls();

  scheduleUIControls();
}

function patchUIControlsNavigation() {
  const originalPushState = history.pushState;

  history.pushState = function (...args) {
    const result = originalPushState.apply(this, args);

    setTimeout(handleUIControlsNavigation, 50);

    return result;
  };

  const originalReplaceState = history.replaceState;

  history.replaceState = function (...args) {
    const result = originalReplaceState.apply(this, args);

    setTimeout(handleUIControlsNavigation, 50);

    return result;
  };

  window.addEventListener('popstate', () => {
    setTimeout(handleUIControlsNavigation, 50);
  });

  window.addEventListener('yt-navigate-finish', () => {
    setTimeout(handleUIControlsNavigation, 50);
  });

  uiControlsLog('🧭 UI Controls navigation hooks installed');
}

// ============================================================
// STORAGE SYNC
// ============================================================

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || !changes[UI_CONTROLS_STORAGE_KEY]) {
    return;
  }

  uiControlsSettings = {
    ...DEFAULT_UI_SETTINGS,
    ...(changes[UI_CONTROLS_STORAGE_KEY].newValue || {}),
  };

  uiControlsLog('💬 UI Controls changed:', uiControlsSettings);

  applyUIControls();
});

// ============================================================
// PUBLIC API
// ============================================================

window.youtubePowerTools = {
  ...(window.youtubePowerTools || {}),

  setUIControl,
  getUIControlsSettings,
  applyUIControls,
  restoreAllUIControls,
};

// ============================================================
// INITIALIZE
// ============================================================

(async function initUIControls() {
  await loadUIControlsSettings();

  patchUIControlsNavigation();

  startUIControlsObserver();

  setTimeout(() => {
    applyUIControls();
  }, 500);

  uiControlsLog('💬 YouTube Power Tools - UI Controls loaded');
})();
