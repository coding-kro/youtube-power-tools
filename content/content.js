(() => {
  'use strict';

  // =========================================================
  // LOGGER HELPERS
  // =========================================================

  function contentLog(...args) {
    window.youtubePowerToolsLogger?.log(...args);
  }

  function contentWarn(...args) {
    window.youtubePowerToolsLogger?.warn(...args);
  }

  function contentError(...args) {
    window.youtubePowerToolsLogger?.error(...args);
  }

  // =========================================================
  // STATE
  // =========================================================

  let currentVideo = null;
  let currentPageUrl = window.location.href;

  let navigationTimer = null;
  let navigationInterval = null;

  let videoDetectionScheduled = false;

  let settingsListenerAttached = false;
  let keyboardListenerAttached = false;

  let currentSettings = null;

  let speedRestoreTimer1 = null;
  let speedRestoreTimer2 = null;

  let loopStart = null;
  let loopEnd = null;
  let loopEnabled = false;

  // =========================================================
  // CONFIG
  // =========================================================

  const MIN_SPEED = 0.25;
  const MAX_SPEED = 10;
  const SPEED_STEP = 0.25;

  const MIN_SEEK = 1;
  const MAX_SEEK = 600;

  const FALLBACK_DEFAULT_SPEED = 1;

  const KEYBOARD_CONFIG = {
    frameStep: 1 / 30,
  };

  const NAVIGATION_CHECK_INTERVAL = 1000;
  const NAVIGATION_DELAY = 700;

  // =========================================================
  // FALLBACK SETTINGS
  // =========================================================

  const FALLBACK_SETTINGS = {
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

  // =========================================================
  // SETTINGS
  // =========================================================

  function mergeSettings(settings) {
    const source = settings && typeof settings === 'object' ? settings : {};

    return {
      ...FALLBACK_SETTINGS,
      ...source,

      playback: {
        ...FALLBACK_SETTINGS.playback,
        ...(source.playback || {}),
      },

      interface: {
        ...FALLBACK_SETTINGS.interface,
        ...(source.interface || {}),
      },

      tools: {
        ...FALLBACK_SETTINGS.tools,
        ...(source.tools || {}),
      },
    };
  }

  async function getYPTSettings(forceRefresh = false) {
    if (currentSettings && !forceRefresh) {
      return currentSettings;
    }

    try {
      if (
        window.youtubePowerTools &&
        typeof window.youtubePowerTools.getSettings === 'function'
      ) {
        currentSettings = mergeSettings(
          await window.youtubePowerTools.getSettings(),
        );

        return currentSettings;
      }

      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        const result = await chrome.storage.local.get(
          'youtubePowerToolsSettings',
        );

        currentSettings = mergeSettings(result?.youtubePowerToolsSettings);

        return currentSettings;
      }
    } catch (error) {
      contentWarn('⚠️ Unable to read YPT settings:', error);
    }

    currentSettings = mergeSettings(FALLBACK_SETTINGS);

    return currentSettings;
  }

  async function getConfiguredDefaultSpeed() {
    const settings = await getYPTSettings();

    let speed = Number(settings?.playback?.defaultSpeed);

    if (!Number.isFinite(speed)) {
      speed = FALLBACK_DEFAULT_SPEED;
    }

    return Math.min(MAX_SPEED, Math.max(MIN_SPEED, speed));
  }

  // =========================================================
  // SEEK SETTINGS
  // =========================================================

  function getSeekAmount(direction) {
    const settings = currentSettings || mergeSettings(FALLBACK_SETTINGS);

    const rawValue =
      direction === 'forward'
        ? settings?.playback?.seekForward
        : settings?.playback?.seekBackward;

    let value = Number(rawValue);

    if (!Number.isFinite(value)) {
      value = 10;
    }

    value = Math.min(MAX_SEEK, Math.max(MIN_SEEK, value));

    return value;
  }

  async function refreshSeekSettings() {
    const settings = await getYPTSettings(true);

    return {
      forward: getSeekAmountFromSettings(settings, 'forward'),
      backward: getSeekAmountFromSettings(settings, 'backward'),
    };
  }

  function getSeekAmountFromSettings(settings, direction) {
    const rawValue =
      direction === 'forward'
        ? settings?.playback?.seekForward
        : settings?.playback?.seekBackward;

    let value = Number(rawValue);

    if (!Number.isFinite(value)) {
      value = 10;
    }

    return Math.min(MAX_SEEK, Math.max(MIN_SEEK, value));
  }

  // =========================================================
  // SEEK VIDEO
  // =========================================================

  async function seekVideo(direction) {
    if (!currentVideo) {
      contentWarn('❌ No video detected');

      return;
    }

    const settings = await getYPTSettings();

    const amount = getSeekAmountFromSettings(settings, direction);

    const currentTime = Number(currentVideo.currentTime);

    if (!Number.isFinite(currentTime)) {
      return;
    }

    let newTime;

    if (direction === 'forward') {
      newTime = currentTime + amount;
    } else {
      newTime = currentTime - amount;
    }

    if (Number.isFinite(currentVideo.duration)) {
      newTime = Math.min(currentVideo.duration, newTime);
    }

    newTime = Math.max(0, newTime);

    currentVideo.currentTime = newTime;

    contentLog(
      direction === 'forward'
        ? `⏩ Seek forward ${amount}s | ${newTime.toFixed(2)}s`
        : `⏪ Seek backward ${amount}s | ${newTime.toFixed(2)}s`,
    );
  }

  // =========================================================
  // VIDEO DETECTION
  // =========================================================

  function findVideo() {
    const videos = document.querySelectorAll('video');

    if (!videos.length) {
      return null;
    }

    for (const video of videos) {
      const rect = video.getBoundingClientRect();

      if (rect.width > 0 && rect.height > 0 && video.readyState >= 1) {
        return video;
      }
    }

    return videos[0];
  }

  function clearSpeedRestoreTimers() {
    if (speedRestoreTimer1) {
      clearTimeout(speedRestoreTimer1);

      speedRestoreTimer1 = null;
    }

    if (speedRestoreTimer2) {
      clearTimeout(speedRestoreTimer2);

      speedRestoreTimer2 = null;
    }
  }

  function setupVideo(video) {
    if (!video) {
      return;
    }

    if (video === currentVideo) {
      return;
    }

    clearSpeedRestoreTimers();

    currentVideo = video;

    contentLog('🎬 Video detected');

    contentLog('🌐 Page:', window.location.href);

    // =======================================================
    // VIDEO EVENTS
    // =======================================================

    if (!video.dataset.youtubePowerToolsSetup) {
      video.addEventListener('play', handlePlay);

      video.addEventListener('pause', handlePause);

      video.addEventListener('loadedmetadata', handleMetadata);

      video.addEventListener('ended', handleEnded);

      video.addEventListener('timeupdate', handleLoop);

      video.dataset.youtubePowerToolsSetup = 'true';

      contentLog('🔗 Video events attached');
    }

    if (video.readyState >= 1) {
      logVideoInfo(video);
    }

    restoreSpeed(video);
  }

  // =========================================================
  // VIDEO EVENTS
  // =========================================================

  function handlePlay() {
    contentLog('▶️ Video playing');
  }

  function handlePause() {
    contentLog('⏸️ Video paused');
  }

  function handleMetadata() {
    if (!currentVideo) {
      return;
    }

    contentLog('📊 Video metadata loaded');

    logVideoInfo(currentVideo);

    restoreSpeed(currentVideo);
  }

  function handleEnded() {
    contentLog('🏁 Video ended');
  }

  function logVideoInfo(video) {
    if (!video) {
      return;
    }

    contentLog('⏱️ Duration:', video.duration);

    contentLog('📍 Current time:', video.currentTime);
  }

  // =========================================================
  // STORAGE SAFETY
  // =========================================================

  function isExtensionContextValid() {
    return typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;
  }

  // =========================================================
  // SPEED MEMORY
  // =========================================================

  function saveSpeed(speed) {
    if (!isExtensionContextValid()) {
      contentWarn('⚠️ Extension context unavailable. Speed not saved.');

      return;
    }

    try {
      chrome.storage.local.set(
        {
          globalSpeed: speed,
        },
        () => {
          if (chrome.runtime.lastError) {
            contentWarn(
              '⚠️ Speed save failed:',
              chrome.runtime.lastError.message,
            );

            return;
          }

          contentLog(`💾 Speed saved: ${speed}x`);
        },
      );
    } catch (error) {
      contentWarn('⚠️ Unable to save speed:', error);
    }
  }

  // =========================================================
  // RESTORE SPEED
  // =========================================================

  async function restoreSpeed(video = currentVideo) {
    if (!video) {
      return;
    }

    clearSpeedRestoreTimers();

    try {
      const settings = await getYPTSettings();

      if (video !== currentVideo) {
        return;
      }

      if (settings.enabled === false) {
        return;
      }

      const rememberSpeed = settings.playback?.rememberSpeed !== false;

      const configuredDefault = await getConfiguredDefaultSpeed();

      if (rememberSpeed && isExtensionContextValid()) {
        chrome.storage.local.get(['globalSpeed'], (result) => {
          if (chrome.runtime.lastError) {
            contentWarn(
              '⚠️ Speed restore failed:',
              chrome.runtime.lastError.message,
            );

            if (video === currentVideo) {
              video.playbackRate = configuredDefault;
            }

            return;
          }

          if (video !== currentVideo) {
            return;
          }

          let savedSpeed = result.globalSpeed;

          if (typeof savedSpeed !== 'number' || !Number.isFinite(savedSpeed)) {
            savedSpeed = configuredDefault;
          }

          savedSpeed = Math.min(MAX_SPEED, Math.max(MIN_SPEED, savedSpeed));

          contentLog(`📦 Remembered speed: ${savedSpeed}x`);

          video.playbackRate = savedSpeed;

          speedRestoreTimer1 = setTimeout(() => {
            speedRestoreTimer1 = null;

            if (video === currentVideo) {
              video.playbackRate = savedSpeed;
            }
          }, 500);

          speedRestoreTimer2 = setTimeout(() => {
            speedRestoreTimer2 = null;

            if (video === currentVideo) {
              video.playbackRate = savedSpeed;

              contentLog(`🔁 Speed restored: ${savedSpeed}x`);
            }
          }, 1500);
        });

        return;
      }

      contentLog(`⚡ Using default speed: ${configuredDefault}x`);

      video.playbackRate = configuredDefault;
    } catch (error) {
      contentWarn('⚠️ Unable to restore speed:', error);

      if (video === currentVideo) {
        video.playbackRate = FALLBACK_DEFAULT_SPEED;
      }
    }
  }

  // =========================================================
  // SPEED CONTROL
  // =========================================================

  function setPlaybackSpeed(speed, shouldSave = true) {
    if (!currentVideo) {
      contentWarn('❌ No video detected');

      return;
    }

    let numericSpeed = Number(speed);

    if (!Number.isFinite(numericSpeed)) {
      contentWarn(
        '⚠️ Invalid playback speed received:',
        speed,
        '→ using default speed',
      );

      numericSpeed = FALLBACK_DEFAULT_SPEED;
    }

    const safeSpeed = Math.min(MAX_SPEED, Math.max(MIN_SPEED, numericSpeed));

    if (!Number.isFinite(safeSpeed)) {
      contentError('❌ Safe playback speed is still invalid:', safeSpeed);

      return;
    }

    try {
      currentVideo.playbackRate = safeSpeed;

      contentLog(`⚡ Playback speed: ${safeSpeed}x`);

      if (shouldSave) {
        saveSpeed(safeSpeed);
      }
    } catch (error) {
      contentError('❌ Failed to set playback speed:', error);
    }
  }

  function increaseSpeed() {
    if (!currentVideo) {
      contentWarn('❌ No video detected');

      return;
    }

    setPlaybackSpeed(currentVideo.playbackRate + SPEED_STEP);
  }

  function decreaseSpeed() {
    if (!currentVideo) {
      contentWarn('❌ No video detected');

      return;
    }

    setPlaybackSpeed(currentVideo.playbackRate - SPEED_STEP);
  }

  async function resetSpeed() {
    if (!currentVideo) {
      contentWarn('❌ No video detected');

      return;
    }

    const defaultSpeed = await getConfiguredDefaultSpeed();

    setPlaybackSpeed(defaultSpeed, true);

    contentLog(`🔄 Speed reset to configured default: ${defaultSpeed}x`);
  }

  // =========================================================
  // LIVE SETTINGS CHANGE
  // =========================================================

  function listenForSettingsChanges() {
    if (settingsListenerAttached) {
      return;
    }

    if (typeof chrome === 'undefined' || !chrome.storage?.onChanged) {
      return;
    }

    settingsListenerAttached = true;

    chrome.storage.onChanged.addListener(async (changes, areaName) => {
      if (areaName !== 'local' || !changes.youtubePowerToolsSettings) {
        return;
      }

      const oldSettings = changes.youtubePowerToolsSettings.oldValue;

      const newSettings = changes.youtubePowerToolsSettings.newValue;

      currentSettings = mergeSettings(newSettings);

      contentLog('⚙️ Settings changed:', newSettings);

      const oldDefaultSpeed = Number(oldSettings?.playback?.defaultSpeed);

      const newDefaultSpeed = Number(newSettings?.playback?.defaultSpeed);

      if (oldDefaultSpeed !== newDefaultSpeed) {
        if (currentVideo) {
          const speed = await getConfiguredDefaultSpeed();

          if (currentVideo) {
            currentVideo.playbackRate = speed;
          }

          contentLog(`⚡ New default speed applied: ${speed}x`);
        }
      }

      // Refresh seek settings immediately.
      // Arrow keys will use the new values
      // without requiring a page reload.
      currentSettings = mergeSettings(newSettings);

      const forward = getSeekAmountFromSettings(currentSettings, 'forward');

      const backward = getSeekAmountFromSettings(currentSettings, 'backward');

      contentLog(`⏩ Seek forward: ${forward}s`);

      contentLog(`⏪ Seek backward: ${backward}s`);
    });

    contentLog('👂 Settings change listener started');
  }

  // =========================================================
  // FRAME-BY-FRAME CONTROLS
  // =========================================================

  function nextFrame() {
    if (!currentVideo) {
      contentWarn('❌ No video detected');

      return;
    }

    if (!currentVideo.paused) {
      currentVideo.pause();
    }

    const newTime = currentVideo.currentTime + KEYBOARD_CONFIG.frameStep;

    if (Number.isFinite(currentVideo.duration)) {
      currentVideo.currentTime = Math.min(currentVideo.duration, newTime);
    } else {
      currentVideo.currentTime = newTime;
    }

    contentLog(`➡️ Next frame | ${currentVideo.currentTime.toFixed(3)}s`);
  }

  function previousFrame() {
    if (!currentVideo) {
      contentWarn('❌ No video detected');

      return;
    }

    if (!currentVideo.paused) {
      currentVideo.pause();
    }

    const newTime = currentVideo.currentTime - KEYBOARD_CONFIG.frameStep;

    currentVideo.currentTime = Math.max(0, newTime);

    contentLog(`⬅️ Previous frame | ${currentVideo.currentTime.toFixed(3)}s`);
  }

  // =========================================================
  // A-B LOOP SYSTEM
  // =========================================================

  function setLoopStart() {
    if (!currentVideo) {
      contentWarn('❌ No video detected');

      return;
    }

    if (!Number.isFinite(currentVideo.duration)) {
      contentWarn('⚠️ Video duration not available');

      return;
    }

    loopStart = currentVideo.currentTime;

    if (loopEnd !== null && loopEnd <= loopStart) {
      loopEnd = null;
      loopEnabled = false;

      contentWarn('⚠️ Existing loop end was before start. B point cleared.');
    }

    contentLog(`🔵 Loop A set: ${loopStart.toFixed(3)}s`);
  }

  function setLoopEnd() {
    if (!currentVideo) {
      contentWarn('❌ No video detected');

      return;
    }

    if (!Number.isFinite(currentVideo.duration)) {
      contentWarn('⚠️ Video duration not available');

      return;
    }

    if (loopStart === null) {
      contentWarn('⚠️ Set Loop A before setting Loop B');

      return;
    }

    const currentTime = currentVideo.currentTime;

    if (currentTime <= loopStart) {
      contentWarn('⚠️ Loop B must be after Loop A');

      return;
    }

    loopEnd = currentTime;

    loopEnabled = true;

    contentLog(`🟢 Loop B set: ${loopEnd.toFixed(3)}s`);

    contentLog(
      `🔁 A-B Loop enabled: ${loopStart.toFixed(3)}s → ${loopEnd.toFixed(3)}s`,
    );
  }

  function clearLoop() {
    loopStart = null;
    loopEnd = null;
    loopEnabled = false;

    contentLog('⏹️ A-B Loop cleared');
  }

  function handleLoop() {
    if (
      !currentVideo ||
      !loopEnabled ||
      loopStart === null ||
      loopEnd === null
    ) {
      return;
    }

    if (currentVideo.currentTime >= loopEnd) {
      currentVideo.currentTime = loopStart;

      contentLog(`🔁 Loop restart: ${loopStart.toFixed(3)}s`);
    }
  }

  // =========================================================
  // INPUT DETECTION
  // =========================================================

  function isTypingTarget(element) {
    if (!element) {
      return false;
    }

    const tagName = element.tagName?.toLowerCase();

    if (tagName === 'input' || tagName === 'textarea') {
      return true;
    }

    return element.isContentEditable;
  }

  // =========================================================
  // CUSTOM KEYBOARD CONTROLS
  // =========================================================

  function handleKeyboard(event) {
    if (isTypingTarget(event.target)) {
      return;
    }

    if (event.ctrlKey || event.altKey || event.metaKey) {
      return;
    }

    if (event.repeat) {
      return;
    }

    // =======================================================
    // A-B LOOP
    // =======================================================

    if (event.shiftKey && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      contentLog('🔵 Setting Loop A');

      setLoopStart();

      return;
    }

    if (event.shiftKey && event.key.toLowerCase() === 'b') {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      contentLog('🟢 Setting Loop B');

      setLoopEnd();

      return;
    }

    if (event.shiftKey && event.key.toLowerCase() === 'c') {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      contentLog('⏹️ Clearing A-B Loop');

      clearLoop();

      return;
    }

    // =======================================================
    // FRAME CONTROLS
    // =======================================================

    if (event.shiftKey && event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      contentLog('➡️ Next frame');

      nextFrame();

      return;
    }

    if (event.shiftKey && event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      contentLog('⬅️ Previous frame');

      previousFrame();

      return;
    }

    // =======================================================
    // NORMAL SEEK CONTROLS
    // =======================================================

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      contentLog('⏩ Seeking forward');

      seekVideo('forward');

      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      contentLog('⏪ Seeking backward');

      seekVideo('backward');

      return;
    }

    // =======================================================
    // SPEED CONTROLS
    // =======================================================

    switch (event.key) {
      case ']':
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        contentLog('⬆️ Increasing speed');

        increaseSpeed();

        return;

      case '[':
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        contentLog('⬇️ Decreasing speed');

        decreaseSpeed();

        return;

      case '\\':
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        contentLog('🔄 Resetting speed');

        resetSpeed();

        return;

      default:
        return;
    }
  }

  function attachKeyboardListener() {
    if (keyboardListenerAttached) {
      return;
    }

    document.addEventListener('keydown', handleKeyboard, true);

    keyboardListenerAttached = true;

    contentLog('⌨️ Keyboard listener attached');
  }

  // =========================================================
  // GLOBAL API
  // =========================================================

  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools !== 'object'
  ) {
    window.youtubePowerTools = {};
  }

  Object.assign(window.youtubePowerTools, {
    setSpeed: setPlaybackSpeed,
    increaseSpeed,
    decreaseSpeed,
    resetSpeed,

    nextFrame,
    previousFrame,

    seekForward: () => seekVideo('forward'),

    seekBackward: () => seekVideo('backward'),

    setLoopStart,
    setLoopEnd,
    clearLoop,

    getCurrentVideo: () => currentVideo,

    getCurrentVideoId: () => {
      try {
        const url = new URL(window.location.href);

        if (url.pathname === '/watch') {
          return url.searchParams.get('v');
        }

        if (url.pathname.startsWith('/shorts/')) {
          return url.pathname.split('/shorts/')[1]?.split('/')[0] || null;
        }

        if (url.pathname.startsWith('/live/')) {
          return url.pathname.split('/live/')[1]?.split('/')[0] || null;
        }

        return null;
      } catch {
        return null;
      }
    },

    getCurrentVideoTime: () => currentVideo?.currentTime || 0,
  });

  // =========================================================
  // YOUTUBE NAVIGATION DETECTION
  // =========================================================

  function detectNavigation() {
    const newUrl = window.location.href;

    if (newUrl === currentPageUrl) {
      return;
    }

    contentLog('🔄 YouTube navigation detected');

    contentLog('📍 Old URL:', currentPageUrl);

    contentLog('📍 New URL:', newUrl);

    currentPageUrl = newUrl;

    if (navigationTimer) {
      clearTimeout(navigationTimer);

      navigationTimer = null;
    }

    navigationTimer = setTimeout(() => {
      navigationTimer = null;

      const video = findVideo();

      if (!video) {
        contentLog('⏳ Video not available yet');

        return;
      }

      if (video === currentVideo) {
        contentLog('🎬 Same video element detected — skipping setup');

        return;
      }

      contentLog('🎬 New video element found after navigation');

      setupVideo(video);
    }, NAVIGATION_DELAY);
  }

  // =========================================================
  // VIDEO DETECTOR
  // =========================================================

  function detectVideo() {
    const video = findVideo();

    if (!video) {
      return;
    }

    setupVideo(video);
  }

  // =========================================================
  // MUTATION OBSERVER
  // =========================================================

  function scheduleVideoDetection() {
    if (videoDetectionScheduled) {
      return;
    }

    videoDetectionScheduled = true;

    requestAnimationFrame(() => {
      videoDetectionScheduled = false;

      detectVideo();
    });
  }

  const observer = new MutationObserver(() => {
    scheduleVideoDetection();
  });

  if (document.body) {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  // =========================================================
  // CLEANUP
  // =========================================================

  function cleanup() {
    if (navigationTimer) {
      clearTimeout(navigationTimer);

      navigationTimer = null;
    }

    if (navigationInterval) {
      clearInterval(navigationInterval);

      navigationInterval = null;
    }

    clearSpeedRestoreTimers();

    if (observer) {
      observer.disconnect();
    }

    if (keyboardListenerAttached) {
      document.removeEventListener('keydown', handleKeyboard, true);

      keyboardListenerAttached = false;
    }

    currentVideo = null;
  }

  // =========================================================
  // START
  // =========================================================

  attachKeyboardListener();

  detectVideo();

  getYPTSettings()
    .then(() => {
      listenForSettingsChanges();
    })
    .catch(() => {
      listenForSettingsChanges();
    });

  navigationInterval = setInterval(detectNavigation, NAVIGATION_CHECK_INTERVAL);

  // =========================================================
  // GLOBAL CLEANUP API
  // =========================================================

  window.youtubePowerTools.cleanupContent = cleanup;

  // =========================================================
  // STARTUP LOGS
  // =========================================================

  contentLog('👀 Video detector started');

  contentLog('⌨️ Custom keyboard controls started');

  contentLog('⚡ Speed shortcuts: [ ] ');

  contentLog('⏩ Seek shortcuts: ← / →');

  contentLog('🎞️ Frame shortcuts: Shift + ← / →');

  contentLog('🧭 YouTube navigation detector started');
})();
