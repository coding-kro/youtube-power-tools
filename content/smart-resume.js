(() => {
  'use strict';

  // LOGGER

  function smartResumeLog(...args) {
    window.youtubePowerToolsLogger?.log(...args);
  }

  function smartResumeWarn(...args) {
    window.youtubePowerToolsLogger?.warn(...args);
  }

  function smartResumeError(...args) {
    window.youtubePowerToolsLogger?.error(...args);
  }

  const STORAGE_KEY = 'smartResumePositions';

  const MIN_RESUME_TIME = 5;
  const END_BUFFER = 5;

  const RESTORE_RETRY_DELAY = 500;
  const MAX_RESTORE_ATTEMPTS = 10;

  const SAVE_INTERVAL = 4000;
  const MAX_STORED_VIDEOS = 100;

  let currentVideo = null;
  let currentVideoId = null;

  let saveTimer = null;
  let restoreTimer = null;

  let restoreAttempts = 0;

  // Prevent Smart Resume from restoring the same video repeatedly.
  let restoredVideoId = null;
  let restoredVideoElement = null;

  let listenersAttached = false;

  // GET VIDEO ID

  function getVideoId() {
    try {
      const url = new URL(window.location.href);

      // /watch?v=VIDEO_ID
      if (url.pathname === '/watch') {
        return url.searchParams.get('v');
      }

      // /shorts/VIDEO_ID
      if (url.pathname.startsWith('/shorts/')) {
        return url.pathname.split('/shorts/')[1]?.split('/')[0] || null;
      }

      // /live/VIDEO_ID
      if (url.pathname.startsWith('/live/')) {
        return url.pathname.split('/live/')[1]?.split('/')[0] || null;
      }

      return null;
    } catch {
      return null;
    }
  }

  // FIND VIDEO

  function findVideo() {
    return (
      document.querySelector('#movie_player video.html5-main-video') ||
      document.querySelector('video.html5-main-video') ||
      document.querySelector('video')
    );
  }

  // STORAGE

  async function getPositions() {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEY);

      if (result[STORAGE_KEY] && typeof result[STORAGE_KEY] === 'object') {
        return result[STORAGE_KEY];
      }

      return {};
    } catch (error) {
      smartResumeWarn('[YPT Smart Resume] Storage read failed:', error);

      return {};
    }
  }

  // SAVE POSITION

  async function savePosition(videoId, time, duration) {
    if (!videoId) {
      return;
    }

    if (!Number.isFinite(time)) {
      return;
    }

    if (time < MIN_RESUME_TIME) {
      return;
    }

    const safeDuration =
      Number.isFinite(duration) && duration > 0 ? duration : 0;

    // Video is basically finished.
    if (safeDuration > 0 && time >= safeDuration - END_BUFFER) {
      return;
    }

    try {
      const positions = await getPositions();

      positions[videoId] = {
        time,
        duration: safeDuration,
        updatedAt: Date.now(),
      };

      const entries = Object.entries(positions);

      if (entries.length > MAX_STORED_VIDEOS) {
        entries.sort((a, b) => (b[1]?.updatedAt || 0) - (a[1]?.updatedAt || 0));

        const trimmed = {};

        entries.slice(0, MAX_STORED_VIDEOS).forEach(([id, data]) => {
          trimmed[id] = data;
        });

        await chrome.storage.local.set({
          [STORAGE_KEY]: trimmed,
        });
      } else {
        await chrome.storage.local.set({
          [STORAGE_KEY]: positions,
        });
      }
    } catch (error) {
      smartResumeWarn('[YPT Smart Resume] Storage save failed:', error);
    }
  }

  // SAVE CURRENT VIDEO

  async function saveCurrentPosition() {
    if (!currentVideo || !currentVideoId) {
      return;
    }

    const video = currentVideo;

    if (!Number.isFinite(video.currentTime)) {
      return;
    }

    await savePosition(currentVideoId, video.currentTime, video.duration);
  }

  // RESTORE POSITION

  async function restoreCurrentPosition() {
    if (!currentVideo || !currentVideoId) {
      return;
    }

    const video = currentVideo;
    const videoId = currentVideoId;

    // Never restore the same video more than once.
    if (restoredVideoId === videoId && restoredVideoElement === video) {
      return;
    }

    // Video metadata is not ready yet.
    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      scheduleRestoreRetry();

      return;
    }

    try {
      const positions = await getPositions();

      const saved = positions[videoId];

      // No saved position.
      if (!saved || !Number.isFinite(saved.time)) {
        markAsRestored(videoId, video);

        return;
      }

      const savedTime = saved.time;

      // Too close to beginning.
      if (savedTime <= MIN_RESUME_TIME) {
        markAsRestored(videoId, video);

        return;
      }

      // Already basically finished.
      if (savedTime >= video.duration - END_BUFFER) {
        markAsRestored(videoId, video);

        return;
      }

      const resumeTime = Math.min(savedTime, video.duration - END_BUFFER);

      if (resumeTime <= 0) {
        markAsRestored(videoId, video);

        return;
      }

      // Mark BEFORE changing currentTime.
      // This prevents events caused by seeking from
      // triggering another restore.
      markAsRestored(videoId, video);

      video.currentTime = resumeTime;

      smartResumeLog(`[YPT Smart Resume] Resumed at ${formatTime(resumeTime)}`);
    } catch (error) {
      smartResumeWarn('[YPT Smart Resume] Restore failed:', error);
    }
  }

  // MARK RESTORED

  function markAsRestored(videoId, video) {
    restoredVideoId = videoId;
    restoredVideoElement = video;

    restoreAttempts = 0;

    if (restoreTimer) {
      clearTimeout(restoreTimer);

      restoreTimer = null;
    }
  }

  // RESTORE RETRY

  function scheduleRestoreRetry() {
    if (restoreTimer) {
      return;
    }

    if (restoreAttempts >= MAX_RESTORE_ATTEMPTS) {
      return;
    }

    restoreAttempts++;

    restoreTimer = setTimeout(() => {
      restoreTimer = null;

      restoreCurrentPosition();
    }, RESTORE_RETRY_DELAY);
  }

  // FORMAT TIME

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) {
      return '0:00';
    }

    const totalSeconds = Math.max(0, Math.floor(seconds));

    const minutes = Math.floor(totalSeconds / 60);

    const remainingSeconds = totalSeconds % 60;

    return `${minutes}:` + `${String(remainingSeconds).padStart(2, '0')}`;
  }

  // SAVE TIMER

  function scheduleSave() {
    if (saveTimer) {
      return;
    }

    saveTimer = setTimeout(async () => {
      saveTimer = null;

      await saveCurrentPosition();
    }, SAVE_INTERVAL);
  }

  // VIDEO EVENTS

  function handleLoadedMetadata() {
    // Do NOT blindly restore every time metadata fires.
    restoreCurrentPosition();
  }

  function handleCanPlay() {
    // Do NOT blindly restore every time canplay fires.
    restoreCurrentPosition();
  }

  function handleTimeUpdate() {
    scheduleSave();
  }

  function handlePause() {
    saveCurrentPosition();
  }

  async function handleEnded() {
    await clearSavedPosition(currentVideoId);
  }

  // CLEAR SAVED POSITION

  async function clearSavedPosition(videoId) {
    if (!videoId) {
      return;
    }

    try {
      const positions = await getPositions();

      if (!positions[videoId]) {
        return;
      }

      delete positions[videoId];

      await chrome.storage.local.set({
        [STORAGE_KEY]: positions,
      });

      smartResumeLog(`[YPT Smart Resume] Cleared completed video: ${videoId}`);
    } catch (error) {
      smartResumeWarn('[YPT Smart Resume] Could not clear position:', error);
    }
  }

  // DETACH VIDEO

  function detachVideo() {
    if (!currentVideo || !listenersAttached) {
      return;
    }

    currentVideo.removeEventListener('loadedmetadata', handleLoadedMetadata);

    currentVideo.removeEventListener('canplay', handleCanPlay);

    currentVideo.removeEventListener('timeupdate', handleTimeUpdate);

    currentVideo.removeEventListener('pause', handlePause);

    currentVideo.removeEventListener('ended', handleEnded);

    listenersAttached = false;
  }

  // ATTACH VIDEO

  async function attachVideo(video, videoId) {
    if (!video || !videoId) {
      return;
    }

    // Same video element + same video ID.
    if (currentVideo === video && currentVideoId === videoId) {
      return;
    }

    // Save previous video before switching.
    if (currentVideo && currentVideoId) {
      await saveCurrentPosition();
    }

    detachVideo();

    if (restoreTimer) {
      clearTimeout(restoreTimer);

      restoreTimer = null;
    }

    if (saveTimer) {
      clearTimeout(saveTimer);

      saveTimer = null;
    }

    // NEW VIDEO

    currentVideo = video;
    currentVideoId = videoId;

    // Reset restore state ONLY for a genuinely new video ID.
    if (restoredVideoId !== videoId) {
      restoredVideoId = null;
      restoredVideoElement = null;
    }

    restoreAttempts = 0;

    // EVENTS

    video.addEventListener('loadedmetadata', handleLoadedMetadata);

    video.addEventListener('canplay', handleCanPlay);

    video.addEventListener('timeupdate', handleTimeUpdate);

    video.addEventListener('pause', handlePause);

    video.addEventListener('ended', handleEnded);

    listenersAttached = true;

    // VIDEO MAY ALREADY BE READY

    if (Number.isFinite(video.duration) && video.duration > 0) {
      setTimeout(() => {
        restoreCurrentPosition();
      }, 500);
    }
  }

  // CHECK VIDEO

  function checkVideo() {
    const videoId = getVideoId();

    if (!videoId) {
      return;
    }

    const video = findVideo();

    if (!video) {
      return;
    }

    attachVideo(video, videoId);
  }

  // SPA NAVIGATION

  function hookNavigation() {
    const originalPushState = history.pushState;

    const originalReplaceState = history.replaceState;

    history.pushState = function (...args) {
      const result = originalPushState.apply(this, args);

      setTimeout(checkVideo, 300);

      setTimeout(checkVideo, 1000);

      return result;
    };

    history.replaceState = function (...args) {
      const result = originalReplaceState.apply(this, args);

      setTimeout(checkVideo, 300);

      setTimeout(checkVideo, 1000);

      return result;
    };

    window.addEventListener('popstate', () => {
      setTimeout(checkVideo, 300);

      setTimeout(checkVideo, 1000);
    });

    document.addEventListener('yt-navigate-finish', () => {
      setTimeout(checkVideo, 300);

      setTimeout(checkVideo, 1000);
    });
  }

  // VISIBILITY

  function handleVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      saveCurrentPosition();
    }
  }

  function handlePageHide() {
    saveCurrentPosition();
  }

  // MUTATION OBSERVER

  function observeYouTube() {
    const observer = new MutationObserver(() => {
      checkVideo();
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  // PUBLIC API

  window.youtubePowerTools = {
    ...(window.youtubePowerTools || {}),

    saveCurrentPosition,

    restoreCurrentPosition,

    clearResumePosition: () => clearSavedPosition(currentVideoId),

    getCurrentVideoId: () => currentVideoId,
  };

  // INITIALIZE

  function initialize() {
    smartResumeLog('[YPT Smart Resume] Loaded');

    hookNavigation();

    document.addEventListener('visibilitychange', handleVisibilityChange);

    window.addEventListener('pagehide', handlePageHide);

    observeYouTube();

    checkVideo();

    // YouTube SPA can replace the video element.
    // This only attaches when the element/video actually changes.
    setInterval(checkVideo, 1500);
  }

  initialize();
})();
