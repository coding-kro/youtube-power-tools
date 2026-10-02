const SETTINGS_KEY = 'youtubePowerToolsSettings';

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

//  ELEMENTS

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

const resetSettings = document.getElementById('resetSettings');

const saveStatus = document.getElementById('saveStatus');

const statusDot = document.getElementById('statusDot');

//  HELPERS

function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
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

//  LOAD SETTINGS

async function loadSettings() {
  const result = await chrome.storage.local.get(SETTINGS_KEY);

  const settings = mergeSettings(result[SETTINGS_KEY]);

  applySettingsToUI(settings);
}

//  APPLY SETTINGS TO UI

function applySettingsToUI(settings) {
  enabled.checked = settings.enabled;

  rememberSpeed.checked = settings.playback.rememberSpeed;

  rememberPosition.checked = settings.playback.rememberPosition;

  defaultSpeed.value = String(settings.playback.defaultSpeed);

  seekForward.value = String(settings.playback.seekForward);

  seekBackward.value = String(settings.playback.seekBackward);

  autoResume.checked = settings.playback.autoResume;

  controlBar.checked = settings.interface.controlBar;

  tooltips.checked = settings.interface.tooltips;

  compactControls.checked = settings.interface.compactControls;

  screenshots.checked = settings.tools.screenshots;

  bookmarks.checked = settings.tools.bookmarks;

  queue.checked = settings.tools.queue;

  videoTools.checked = settings.tools.videoTools;

  updateStatusIndicator(settings.enabled);
}

//  GET SETTINGS FROM UI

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

//  SAVE SETTINGS

async function saveSettings() {
  const settings = getSettingsFromUI();

  await chrome.storage.local.set({
    [SETTINGS_KEY]: settings,
  });

  updateStatusIndicator(settings.enabled);

  showSaveStatus('Settings saved', 'success');
}

//  STATUS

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

//  RESET

async function handleReset() {
  const confirmed = confirm('Reset all YouTube Power Tools settings?');

  if (!confirmed) {
    return;
  }

  const defaults = cloneDefaults();

  await chrome.storage.local.set({
    [SETTINGS_KEY]: defaults,
  });

  applySettingsToUI(defaults);

  showSaveStatus('Settings reset', 'success');
}

//  EVENTS

const controls = [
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

controls.forEach((control) => {
  control.addEventListener('change', saveSettings);
});

resetSettings.addEventListener('click', handleReset);

//  START

loadSettings().catch((error) => {
  console.error('[YPT Popup] Failed to load settings:', error);

  showSaveStatus('Failed to load settings', 'error');
});
