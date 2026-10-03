console.log('⚡ YouTube Power Tools loaded!');

let currentVideo = null;
let currentPageUrl = window.location.href;
let navigationTimer = null;

let loopStart = null;
let loopEnd = null;
let loopEnabled = false;

// CONFIG

const MIN_SPEED = 0.25;
const MAX_SPEED = 10;
const SPEED_STEP = 0.25;

const FALLBACK_DEFAULT_SPEED = 1;

const KEYBOARD_CONFIG = {
  frameStep: 1 / 30,
};

// SETTINGS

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

async function getYPTSettings() {
  try {
    if (
      window.youtubePowerTools &&
      typeof window.youtubePowerTools.getSettings === 'function'
    ) {
      return await window.youtubePowerTools.getSettings();
    }

    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const result = await chrome.storage.local.get(
        'youtubePowerToolsSettings',
      );

      return {
        ...FALLBACK_SETTINGS,
        ...(result.youtubePowerToolsSettings || {}),
        playback: {
          ...FALLBACK_SETTINGS.playback,
          ...(result.youtubePowerToolsSettings?.playback || {}),
        },
        interface: {
          ...FALLBACK_SETTINGS.interface,
          ...(result.youtubePowerToolsSettings?.interface || {}),
        },
        tools: {
          ...FALLBACK_SETTINGS.tools,
          ...(result.youtubePowerToolsSettings?.tools || {}),
        },
      };
    }
  } catch (error) {
    console.warn('⚠️ Unable to read YPT settings:', error);
  }

  return FALLBACK_SETTINGS;
}

async function getConfiguredDefaultSpeed() {
  const settings = await getYPTSettings();

  let speed = Number(settings?.playback?.defaultSpeed);

  if (!Number.isFinite(speed)) {
    speed = FALLBACK_DEFAULT_SPEED;
  }

  speed = Math.min(MAX_SPEED, Math.max(MIN_SPEED, speed));

  return speed;
}

// VIDEO DETECTION

function findVideo() {
  const videos = document.querySelectorAll('video');

  if (!videos.length) {
    return null;
  }

  // Prefer visible video
  for (const video of videos) {
    const rect = video.getBoundingClientRect();

    if (rect.width > 0 && rect.height > 0 && video.readyState >= 1) {
      return video;
    }
  }

  return videos[0];
}

function setupVideo(video, force = false) {
  if (!video) {
    return;
  }

  if (video === currentVideo && !force) {
    return;
  }

  currentVideo = video;

  console.log('🎬 Video detected');
  console.log('🌐 Page:', window.location.href);

  // VIDEO EVENTS

  if (!video.dataset.youtubePowerToolsSetup) {
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('loadedmetadata', handleMetadata);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('timeupdate', handleLoop);

    video.dataset.youtubePowerToolsSetup = 'true';

    console.log('🔗 Video events attached');
  }

  if (video.readyState >= 1) {
    logVideoInfo(video);
  }

  // Restore speed using settings
  restoreSpeed(video);
}

// VIDEO EVENTS

function handlePlay() {
  console.log('▶️ Video playing');
}

function handlePause() {
  console.log('⏸️ Video paused');
}

function handleMetadata() {
  if (!currentVideo) {
    return;
  }

  console.log('📊 Video metadata loaded');

  logVideoInfo(currentVideo);

  restoreSpeed(currentVideo);
}

function handleEnded() {
  console.log('🏁 Video ended');
}

function logVideoInfo(video) {
  if (!video) {
    return;
  }

  console.log('⏱️ Duration:', video.duration);

  console.log('📍 Current time:', video.currentTime);
}

// STORAGE SAFETY

function isExtensionContextValid() {
  return typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;
}

// SPEED MEMORY

function saveSpeed(speed) {
  if (!isExtensionContextValid()) {
    console.warn('⚠️ Extension context unavailable. Speed not saved.');

    return;
  }

  try {
    chrome.storage.local.set(
      {
        globalSpeed: speed,
      },
      () => {
        if (chrome.runtime.lastError) {
          console.warn(
            '⚠️ Speed save failed:',
            chrome.runtime.lastError.message,
          );

          return;
        }

        console.log(`💾 Speed saved: ${speed}x`);
      },
    );
  } catch (error) {
    console.warn('⚠️ Unable to save speed:', error);
  }
}

// RESTORE SPEED

async function restoreSpeed(video = currentVideo) {
  if (!video) {
    return;
  }

  try {
    const settings = await getYPTSettings();

    // Make sure this video is still active
    if (video !== currentVideo) {
      return;
    }

    // Extension disabled
    if (settings.enabled === false) {
      return;
    }

    const rememberSpeed = settings.playback?.rememberSpeed !== false;

    const configuredDefault = await getConfiguredDefaultSpeed();

    // Remember Speed ON

    if (rememberSpeed && isExtensionContextValid()) {
      chrome.storage.local.get(['globalSpeed'], (result) => {
        if (chrome.runtime.lastError) {
          console.warn(
            '⚠️ Speed restore failed:',
            chrome.runtime.lastError.message,
          );

          video.playbackRate = configuredDefault;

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

        console.log(`📦 Remembered speed: ${savedSpeed}x`);

        video.playbackRate = savedSpeed;

        setTimeout(() => {
          if (video === currentVideo) {
            video.playbackRate = savedSpeed;
          }
        }, 500);

        setTimeout(() => {
          if (video === currentVideo) {
            video.playbackRate = savedSpeed;

            console.log(`🔁 Speed restored: ${savedSpeed}x`);
          }
        }, 1500);
      });

      return;
    }

    // Remember Speed OFF

    console.log(`⚡ Using default speed: ${configuredDefault}x`);

    video.playbackRate = configuredDefault;
  } catch (error) {
    console.warn('⚠️ Unable to restore speed:', error);

    video.playbackRate = FALLBACK_DEFAULT_SPEED;
  }
}

// SPEED CONTROL

function setPlaybackSpeed(speed, shouldSave = true) {
  if (!currentVideo) {
    console.log('❌ No video detected');
    return;
  }

  let numericSpeed = Number(speed);

  if (!Number.isFinite(numericSpeed)) {
    console.warn(
      '⚠️ Invalid playback speed received:',
      speed,
      '→ using default speed',
    );

    numericSpeed = FALLBACK_DEFAULT_SPEED;
  }

  const safeSpeed = Math.min(MAX_SPEED, Math.max(MIN_SPEED, numericSpeed));

  if (!Number.isFinite(safeSpeed)) {
    console.error('❌ Safe playback speed is still invalid:', safeSpeed);

    return;
  }

  try {
    currentVideo.playbackRate = safeSpeed;

    console.log(`⚡ Playback speed: ${safeSpeed}x`);

    if (shouldSave) {
      saveSpeed(safeSpeed);
    }
  } catch (error) {
    console.error('❌ Failed to set playback speed:', error);
  }
}

function increaseSpeed() {
  if (!currentVideo) {
    console.log('❌ No video detected');

    return;
  }

  const newSpeed = currentVideo.playbackRate + SPEED_STEP;

  setPlaybackSpeed(newSpeed);
}

function decreaseSpeed() {
  if (!currentVideo) {
    console.log('❌ No video detected');

    return;
  }

  const newSpeed = currentVideo.playbackRate - SPEED_STEP;

  setPlaybackSpeed(newSpeed);
}

async function resetSpeed() {
  if (!currentVideo) {
    console.log('❌ No video detected');

    return;
  }

  const defaultSpeed = await getConfiguredDefaultSpeed();

  setPlaybackSpeed(defaultSpeed, true);

  console.log(`🔄 Speed reset to configured default: ${defaultSpeed}x`);
}

// LIVE SETTINGS CHANGE

function listenForSettingsChanges() {
  if (!chrome.storage || !chrome.storage.onChanged) {
    return;
  }

  chrome.storage.onChanged.addListener(async (changes, areaName) => {
    if (areaName !== 'local' || !changes.youtubePowerToolsSettings) {
      return;
    }

    const oldSettings = changes.youtubePowerToolsSettings.oldValue;

    const newSettings = changes.youtubePowerToolsSettings.newValue;

    console.log('⚙️ Settings changed:', newSettings);

    const oldDefaultSpeed = Number(oldSettings?.playback?.defaultSpeed);

    const newDefaultSpeed = Number(newSettings?.playback?.defaultSpeed);

    // Default speed changed
    if (oldDefaultSpeed !== newDefaultSpeed) {
      if (currentVideo) {
        const speed = await getConfiguredDefaultSpeed();

        currentVideo.playbackRate = speed;

        console.log(`⚡ New default speed applied: ${speed}x`);
      }
    }
  });

  console.log('👂 Settings change listener started');
}

// FRAME-BY-FRAME CONTROLS

function nextFrame() {
  if (!currentVideo) {
    console.log('❌ No video detected');

    return;
  }

  if (!currentVideo.paused) {
    currentVideo.pause();
  }

  const frameStep = KEYBOARD_CONFIG.frameStep;

  const newTime = currentVideo.currentTime + frameStep;

  if (Number.isFinite(currentVideo.duration)) {
    currentVideo.currentTime = Math.min(currentVideo.duration, newTime);
  } else {
    currentVideo.currentTime = newTime;
  }

  console.log(`➡️ Next frame | ${currentVideo.currentTime.toFixed(3)}s`);
}

function previousFrame() {
  if (!currentVideo) {
    console.log('❌ No video detected');

    return;
  }

  if (!currentVideo.paused) {
    currentVideo.pause();
  }

  const frameStep = KEYBOARD_CONFIG.frameStep;

  const newTime = currentVideo.currentTime - frameStep;

  currentVideo.currentTime = Math.max(0, newTime);

  console.log(`⬅️ Previous frame | ${currentVideo.currentTime.toFixed(3)}s`);
}

// A-B LOOP SYSTEM

function setLoopStart() {
  if (!currentVideo) {
    console.log('❌ No video detected');

    return;
  }

  if (!Number.isFinite(currentVideo.duration)) {
    console.log('⚠️ Video duration not available');

    return;
  }

  loopStart = currentVideo.currentTime;

  if (loopEnd !== null && loopEnd <= loopStart) {
    loopEnd = null;
    loopEnabled = false;

    console.log('⚠️ Existing loop end was before start. B point cleared.');
  }

  console.log(`🔵 Loop A set: ${loopStart.toFixed(3)}s`);
}

function setLoopEnd() {
  if (!currentVideo) {
    console.log('❌ No video detected');

    return;
  }

  if (!Number.isFinite(currentVideo.duration)) {
    console.log('⚠️ Video duration not available');

    return;
  }

  if (loopStart === null) {
    console.log('⚠️ Set Loop A before setting Loop B');

    return;
  }

  const currentTime = currentVideo.currentTime;

  if (currentTime <= loopStart) {
    console.log('⚠️ Loop B must be after Loop A');

    return;
  }

  loopEnd = currentTime;
  loopEnabled = true;

  console.log(`🟢 Loop B set: ${loopEnd.toFixed(3)}s`);

  console.log(
    `🔁 A-B Loop enabled: ${loopStart.toFixed(3)}s → ${loopEnd.toFixed(3)}s`,
  );
}

function clearLoop() {
  loopStart = null;
  loopEnd = null;
  loopEnabled = false;

  console.log('⏹️ A-B Loop cleared');
}

function handleLoop() {
  if (!currentVideo || !loopEnabled || loopStart === null || loopEnd === null) {
    return;
  }

  if (currentVideo.currentTime >= loopEnd) {
    currentVideo.currentTime = loopStart;

    console.log(`🔁 Loop restart: ${loopStart.toFixed(3)}s`);
  }
}

// INPUT DETECTION

function isTypingTarget(element) {
  if (!element) {
    return false;
  }

  const tagName = element.tagName?.toLowerCase();

  if (tagName === 'input' || tagName === 'textarea') {
    return true;
  }

  if (element.isContentEditable) {
    return true;
  }

  return false;
}

// CUSTOM KEYBOARD CONTROLS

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

  // A-B LOOP

  if (event.shiftKey && event.key.toLowerCase() === 'a') {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    console.log('🔵 Setting Loop A');

    setLoopStart();

    return;
  }

  if (event.shiftKey && event.key.toLowerCase() === 'b') {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    console.log('🟢 Setting Loop B');

    setLoopEnd();

    return;
  }

  if (event.shiftKey && event.key.toLowerCase() === 'c') {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    console.log('⏹️ Clearing A-B Loop');

    clearLoop();

    return;
  }

  // FRAME CONTROLS

  if (event.shiftKey && event.key === 'ArrowRight') {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    console.log('➡️ Next frame');

    nextFrame();

    return;
  }

  if (event.shiftKey && event.key === 'ArrowLeft') {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    console.log('⬅️ Previous frame');

    previousFrame();

    return;
  }

  // SPEED CONTROLS

  switch (event.key) {
    case ']':
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      console.log('⬆️ Increasing speed');

      increaseSpeed();

      return;

    case '[':
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      console.log('⬇️ Decreasing speed');

      decreaseSpeed();

      return;

    case '\\':
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      console.log('🔄 Resetting speed');

      resetSpeed();

      return;

    default:
      return;
  }
}

document.addEventListener('keydown', handleKeyboard, true);

// GLOBAL API

if (!window.youtubePowerTools || typeof window.youtubePowerTools !== 'object') {
  window.youtubePowerTools = {};
}

Object.assign(window.youtubePowerTools, {
  setSpeed: setPlaybackSpeed,
  increaseSpeed,
  decreaseSpeed,
  resetSpeed,

  nextFrame,
  previousFrame,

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

// YOUTUBE NAVIGATION DETECTION

function detectNavigation() {
  const newUrl = window.location.href;

  if (newUrl === currentPageUrl) {
    return;
  }

  console.log('🔄 YouTube navigation detected');

  console.log('📍 Old URL:', currentPageUrl);

  console.log('📍 New URL:', newUrl);

  currentPageUrl = newUrl;

  if (navigationTimer) {
    clearTimeout(navigationTimer);
  }

  navigationTimer = setTimeout(() => {
    const video = findVideo();

    if (video) {
      console.log('🎬 Checking video after navigation');

      setupVideo(video, true);
    } else {
      console.log('⏳ Video not available yet');
    }
  }, 700);
}

// VIDEO DETECTOR

function detectVideo() {
  const video = findVideo();

  if (!video) {
    return;
  }

  setupVideo(video);
}

// START

detectVideo();

listenForSettingsChanges();

// MUTATION OBSERVER

const observer = new MutationObserver(() => {
  detectVideo();
});

if (document.body) {
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
}

// URL CHECK

setInterval(() => {
  detectNavigation();
}, 500);

// STARTUP LOGS

console.log('👀 Video detector started');

console.log('⌨️ Custom keyboard controls started');

console.log('⚡ Speed shortcuts: [ ] \\');

console.log('🎞️ Frame shortcuts: Shift + ← / →');

console.log('🧭 YouTube navigation detector started');
