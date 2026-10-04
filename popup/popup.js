// ============================================================
// YouTube Power Tools - Popup
// ============================================================

const SETTINGS_KEY = 'youtubePowerToolsSettings';

const SHORTS_STORAGE_KEY = 'shortsCleanerEnabled';
const RECOMMENDATION_STORAGE_KEY = 'recommendationCleanerEnabled';
const UI_CONTROLS_STORAGE_KEY = 'uiControlsSettings';
const FOCUS_MODE_STORAGE_KEY = 'focusModeEnabled';

// ============================================================
// DEFAULT SETTINGS
// ============================================================

const DEFAULT_SETTINGS = {
  enabled: true,

  playback: {
    rememberSpeed: true,
    rememberPosition: true,
    defaultSpeed: 1,
    seekForward: 10,
    seekBackward: 10,
    autoResume: true,
  },

  interface: {
    controlBar: true,
    tooltips: true,
    compactControls: false,
  },

  tools: {
    screenshots: true,
    bookmarks: true,
    queue: true,
    videoTools: true,
  },
};

const DEFAULT_UI_SETTINGS = {
  hideComments: false,
  hideDescription: false,
  hideTranscript: false,
  hideLiveChat: false,
  hideVideoDetails: false,
};

// ============================================================
// ELEMENTS
// ============================================================

const enabled = document.getElementById('enabled');

const rememberSpeed = document.getElementById('rememberSpeed');
const rememberPosition = document.getElementById('rememberPosition');
const defaultSpeed = document.getElementById('defaultSpeed');
const seekForward = document.getElementById('seekForward');
const seekBackward = document.getElementById('seekBackward');
const autoResume = document.getElementById('autoResume');

const controlBar = document.getElementById('controlBar');
const tooltips = document.getElementById('tooltips');
const compactControls = document.getElementById('compactControls');

const screenshots = document.getElementById('screenshots');
const bookmarks = document.getElementById('bookmarks');
const queue = document.getElementById('queue');
const videoTools = document.getElementById('videoTools');

// New distraction controls
const shortsCleaner = document.getElementById('shortsCleaner');
const recommendationCleaner = document.getElementById('recommendationCleaner');
const hideComments = document.getElementById('hideComments');
const hideLiveChat = document.getElementById('hideLiveChat');
const focusMode = document.getElementById('focusMode');

const resetSettings = document.getElementById('resetSettings');
const saveStatus = document.getElementById('saveStatus');
const statusDot = document.getElementById('statusDot');

// ============================================================
// HELPERS
// ============================================================

function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
}

function cloneUIDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_UI_SETTINGS));
}

function mergeSettings(saved) {
  const defaults = cloneDefaults();

  if (!saved || typeof saved !== 'object') {
    return defaults;
  }

  return {
    ...defaults,
    ...saved,

    playback: {
      ...defaults.playback,
      ...(saved.playback || {}),
    },

    interface: {
      ...defaults.interface,
      ...(saved.interface || {}),
    },

    tools: {
      ...defaults.tools,
      ...(saved.tools || {}),
    },
  };
}

function mergeUISettings(saved) {
  const defaults = cloneUIDefaults();

  if (!saved || typeof saved !== 'object') {
    return defaults;
  }

  return {
    ...defaults,
    ...saved,
  };
}

// ============================================================
// LOAD ALL SETTINGS
// ============================================================

async function loadSettings() {
  const result = await chrome.storage.local.get([
    SETTINGS_KEY,
    SHORTS_STORAGE_KEY,
    RECOMMENDATION_STORAGE_KEY,
    UI_CONTROLS_STORAGE_KEY,
    FOCUS_MODE_STORAGE_KEY,
  ]);

  const settings = mergeSettings(result[SETTINGS_KEY]);

  const uiSettings = mergeUISettings(result[UI_CONTROLS_STORAGE_KEY]);

  const shortsEnabled = result[SHORTS_STORAGE_KEY] !== false;

  const recommendationsEnabled = result[RECOMMENDATION_STORAGE_KEY] !== false;

  const focusEnabled = result[FOCUS_MODE_STORAGE_KEY] === true;

  applySettingsToUI(
    settings,
    uiSettings,
    shortsEnabled,
    recommendationsEnabled,
    focusEnabled,
  );
}

// ============================================================
// APPLY SETTINGS TO UI
// ============================================================

function applySettingsToUI(
  settings,
  uiSettings,
  shortsEnabled,
  recommendationsEnabled,
  focusEnabled,
) {
  // ------------------------------------------
  // General
  // ------------------------------------------

  enabled.checked = settings.enabled;

  // ------------------------------------------
  // Playback
  // ------------------------------------------

  rememberSpeed.checked = settings.playback.rememberSpeed;

  rememberPosition.checked = settings.playback.rememberPosition;

  defaultSpeed.value = String(settings.playback.defaultSpeed);

  seekForward.value = String(settings.playback.seekForward);

  seekBackward.value = String(settings.playback.seekBackward);

  autoResume.checked = settings.playback.autoResume;

  // ------------------------------------------
  // Interface
  // ------------------------------------------

  controlBar.checked = settings.interface.controlBar;

  tooltips.checked = settings.interface.tooltips;

  compactControls.checked = settings.interface.compactControls;

  // ------------------------------------------
  // Tools
  // ------------------------------------------

  screenshots.checked = settings.tools.screenshots;

  bookmarks.checked = settings.tools.bookmarks;

  queue.checked = settings.tools.queue;

  videoTools.checked = settings.tools.videoTools;

  // ------------------------------------------
  // Distraction Control
  // ------------------------------------------

  shortsCleaner.checked = shortsEnabled;

  recommendationCleaner.checked = recommendationsEnabled;

  hideComments.checked = uiSettings.hideComments;

  hideLiveChat.checked = uiSettings.hideLiveChat;

  focusMode.checked = focusEnabled;

  // ------------------------------------------
  // Status
  // ------------------------------------------

  updateStatusIndicator(settings.enabled);
}

// ============================================================
// GET MAIN SETTINGS FROM UI
// ============================================================

function getSettingsFromUI() {
  return {
    enabled: enabled.checked,

    playback: {
      rememberSpeed: rememberSpeed.checked,
      rememberPosition: rememberPosition.checked,
      defaultSpeed: Number(defaultSpeed.value),
      seekForward: Number(seekForward.value),
      seekBackward: Number(seekBackward.value),
      autoResume: autoResume.checked,
    },

    interface: {
      controlBar: controlBar.checked,
      tooltips: tooltips.checked,
      compactControls: compactControls.checked,
    },

    tools: {
      screenshots: screenshots.checked,
      bookmarks: bookmarks.checked,
      queue: queue.checked,
      videoTools: videoTools.checked,
    },
  };
}

// ============================================================
// SAVE MAIN SETTINGS
// ============================================================

async function saveMainSettings() {
  const settings = getSettingsFromUI();

  await chrome.storage.local.set({
    [SETTINGS_KEY]: settings,
  });

  updateStatusIndicator(settings.enabled);
}

// ============================================================
// SAVE SHORTS CLEANER
// ============================================================

async function saveShortsCleaner() {
  const isEnabled = shortsCleaner.checked;

  await chrome.storage.local.set({
    [SHORTS_STORAGE_KEY]: isEnabled,
  });

  await sendShortsCleanerMessage(isEnabled);
}

// ============================================================
// SHORTS CLEANER MESSAGE
// ============================================================

async function sendShortsCleanerMessage(enabledValue) {
  try {
    const tabs = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });

    const activeTab = tabs[0];

    if (!activeTab?.id) {
      return;
    }

    await chrome.tabs.sendMessage(activeTab.id, {
      type: 'YPT_SHORTS_CLEANER_CHANGED',
      enabled: enabledValue,
    });
  } catch (error) {
    // The content script may not exist on pages such as
    // chrome:// pages or the Chrome Web Store.
    // Storage has already been updated, so this is safe to ignore.
  }
}

// ============================================================
// SAVE RECOMMENDATION CLEANER
// ============================================================

async function saveRecommendationCleaner() {
  const isEnabled = recommendationCleaner.checked;

  await chrome.storage.local.set({
    [RECOMMENDATION_STORAGE_KEY]: isEnabled,
  });
}

// ============================================================
// SAVE UI CONTROLS
// ============================================================

async function saveUIControls() {
  const result = await chrome.storage.local.get(UI_CONTROLS_STORAGE_KEY);

  const currentSettings = mergeUISettings(result[UI_CONTROLS_STORAGE_KEY]);

  currentSettings.hideComments = hideComments.checked;

  currentSettings.hideLiveChat = hideLiveChat.checked;

  await chrome.storage.local.set({
    [UI_CONTROLS_STORAGE_KEY]: currentSettings,
  });
}

// ============================================================
// SAVE FOCUS MODE
// ============================================================

async function saveFocusMode() {
  const isEnabled = focusMode.checked;

  await chrome.storage.local.set({
    [FOCUS_MODE_STORAGE_KEY]: isEnabled,
  });
}

// ============================================================
// SAVE EVERYTHING
// ============================================================

async function saveSettings() {
  try {
    await saveMainSettings();

    await Promise.all([
      saveShortsCleaner(),
      saveRecommendationCleaner(),
      saveUIControls(),
      saveFocusMode(),
    ]);

    showSaveStatus('Settings saved', 'success');
  } catch (error) {
    console.error('[YPT Popup] Failed to save settings:', error);

    showSaveStatus('Failed to save settings', 'error');
  }
}

// ============================================================
// STATUS
// ============================================================

function updateStatusIndicator(isEnabled) {
  if (isEnabled) {
    statusDot.style.background = '#4ade80';

    statusDot.style.boxShadow = '0 0 10px rgba(74, 222, 128, 0.5)';
  } else {
    statusDot.style.background = '#ef4444';

    statusDot.style.boxShadow = '0 0 10px rgba(239, 68, 68, 0.5)';
  }
}

function showSaveStatus(message, type) {
  saveStatus.textContent = message;

  saveStatus.className = `save-status ${type}`;

  setTimeout(() => {
    saveStatus.textContent = '';

    saveStatus.className = 'save-status';
  }, 1500);
}

// ============================================================
// RESET
// ============================================================

async function handleReset() {
  const confirmed = confirm('Reset all YouTube Power Tools settings?');

  if (!confirmed) {
    return;
  }

  try {
    const defaults = cloneDefaults();
    const uiDefaults = cloneUIDefaults();

    await chrome.storage.local.set({
      // Main settings
      [SETTINGS_KEY]: defaults,

      // Shorts Cleaner
      [SHORTS_STORAGE_KEY]: true,

      // Recommendation Cleaner
      [RECOMMENDATION_STORAGE_KEY]: true,

      // UI Controls
      [UI_CONTROLS_STORAGE_KEY]: uiDefaults,

      // Focus Mode
      [FOCUS_MODE_STORAGE_KEY]: false,
    });

    applySettingsToUI(defaults, uiDefaults, true, true, false);

    // Notify Shorts Cleaner immediately.
    await sendShortsCleanerMessage(true);

    showSaveStatus('Settings reset', 'success');
  } catch (error) {
    console.error('[YPT Popup] Failed to reset settings:', error);

    showSaveStatus('Failed to reset settings', 'error');
  }
}

// ============================================================
// MAIN SETTINGS CONTROLS
// ============================================================

const mainControls = [
  enabled,

  rememberSpeed,
  rememberPosition,
  defaultSpeed,
  seekForward,
  seekBackward,
  autoResume,

  controlBar,
  tooltips,
  compactControls,

  screenshots,
  bookmarks,
  queue,
  videoTools,
];

// ============================================================
// DISCONNECTION / CLEANUP CONTROLS
// ============================================================

const distractionControls = [
  shortsCleaner,
  recommendationCleaner,
  hideComments,
  hideLiveChat,
  focusMode,
];

// ============================================================
// EVENTS
// ============================================================

mainControls.forEach((control) => {
  if (!control) {
    return;
  }

  control.addEventListener('change', saveSettings);
});

distractionControls.forEach((control) => {
  if (!control) {
    return;
  }

  control.addEventListener('change', saveSettings);
});

resetSettings.addEventListener('click', handleReset);

// ============================================================
// START
// ============================================================

loadSettings().catch((error) => {
  console.error('[YPT Popup] Failed to load settings:', error);

  showSaveStatus('Failed to load settings', 'error');
});
