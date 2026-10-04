(() => {
  const STORAGE_KEY = 'youtubePowerToolsSettings';

  const DEFAULT_SETTINGS = {
    enabled: true,

    // Development / debugging
    debug: false,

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

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  }

  function mergeSettings(base, updates) {
    const result = cloneDefaults();

    Object.keys(base || {}).forEach((key) => {
      if (
        base[key] !== null &&
        typeof base[key] === 'object' &&
        !Array.isArray(base[key])
      ) {
        result[key] = {
          ...result[key],
          ...base[key],
        };
      } else {
        result[key] = base[key];
      }
    });

    Object.keys(updates || {}).forEach((key) => {
      if (
        updates[key] !== null &&
        typeof updates[key] === 'object' &&
        !Array.isArray(updates[key])
      ) {
        result[key] = {
          ...result[key],
          ...updates[key],
        };
      } else {
        result[key] = updates[key];
      }
    });

    return result;
  }

  function updateDebugState(settings) {
    window.youtubePowerToolsDebug = settings?.debug === true;
  }

  async function getSettings() {
    const result = await chrome.storage.local.get(STORAGE_KEY);

    const settings = mergeSettings(DEFAULT_SETTINGS, result[STORAGE_KEY]);

    updateDebugState(settings);

    return settings;
  }

  async function saveSettings(updates) {
    const current = await getSettings();

    const updated = mergeSettings(current, updates);

    await chrome.storage.local.set({
      [STORAGE_KEY]: updated,
    });

    updateDebugState(updated);

    window.dispatchEvent(
      new CustomEvent('ypt-settings-changed', {
        detail: updated,
      }),
    );

    return updated;
  }

  async function updateSetting(path, value) {
    const current = await getSettings();

    const parts = path.split('.');

    let target = current;

    for (let i = 0; i < parts.length - 1; i++) {
      if (!target[parts[i]] || typeof target[parts[i]] !== 'object') {
        target[parts[i]] = {};
      }

      target = target[parts[i]];
    }

    target[parts[parts.length - 1]] = value;

    await chrome.storage.local.set({
      [STORAGE_KEY]: current,
    });

    updateDebugState(current);

    window.dispatchEvent(
      new CustomEvent('ypt-settings-changed', {
        detail: current,
      }),
    );

    return current;
  }

  async function resetSettings() {
    const defaults = cloneDefaults();

    await chrome.storage.local.set({
      [STORAGE_KEY]: defaults,
    });

    updateDebugState(defaults);

    window.dispatchEvent(
      new CustomEvent('ypt-settings-changed', {
        detail: defaults,
      }),
    );

    return defaults;
  }

  function getDefaultSettings() {
    return cloneDefaults();
  }

  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools !== 'object'
  ) {
    window.youtubePowerTools = {};
  }

  Object.assign(window.youtubePowerTools, {
    getSettings,
    saveSettings,
    updateSetting,
    resetSettings,
    getDefaultSettings,
  });

  // Initialize debug state
  getSettings()
    .then(() => {
      window.youtubePowerToolsLogger?.log('⚙️ [YPT Settings] Loaded');
    })
    .catch((error) => {
      window.youtubePowerToolsLogger?.error(
        '❌ [YPT Settings] Failed to initialize:',
        error,
      );
    });
})();
