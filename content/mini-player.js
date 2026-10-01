// YouTube Power Tools

(() => {
  'use strict';

  console.log('YouTube Power Tools Mini + Floating Player loaded');

  // DEFAULT WINDOW SETTINGS

  const DEFAULT_WIDTH = 420;
  const DEFAULT_HEIGHT = 280;

  const MIN_WIDTH = 300;
  const MIN_HEIGHT = 210;

  const MAX_WIDTH = 900;
  const MAX_HEIGHT = 650;

  const RESIZE_STEP = 80;

  // STATE

  let miniWindow = null;
  let miniVideo = null;

  let sourceVideo = null;
  let sourceStream = null;

  let videoObserver = null;
  let navigationTimer = null;

  let miniPlayerOpen = false;

  // Style injected into the YouTube page
  // to hide the original player.
  let sourcePlayerStyle = null;

  // FIND YOUTUBE VIDEO

  function getYouTubeVideo() {
    const video = document.querySelector(
      '#movie_player video.html5-main-video',
    );

    if (video) {
      return video;
    }

    return document.querySelector('video');
  }

  // GET VIDEO TITLE

  function getVideoTitle() {
    const titleElement =
      document.querySelector('h1.ytd-watch-metadata yt-formatted-string') ||
      document.querySelector('h1.title');

    if (titleElement?.textContent?.trim()) {
      return titleElement.textContent.trim();
    }

    return (
      document.title.replace(/\s*-\s*YouTube\s*$/i, '').trim() ||
      'YouTube Video'
    );
  }

  // HIDE ORIGINAL YOUTUBE PLAYER

  function hideOriginalPlayer() {
    if (sourcePlayerStyle) {
      sourcePlayerStyle.remove();
      sourcePlayerStyle = null;
    }

    sourcePlayerStyle = document.createElement('style');

    sourcePlayerStyle.id = 'ypt-mini-source-style';

    sourcePlayerStyle.textContent = `
      #movie_player.ypt-mini-source-hidden {
        visibility: hidden !important;
      }
    `;

    document.head.appendChild(sourcePlayerStyle);

    const player = document.querySelector('#movie_player');

    if (player) {
      player.classList.add('ypt-mini-source-hidden');
    }
  }

  // SHOW ORIGINAL YOUTUBE PLAYER

  function showOriginalPlayer() {
    const player = document.querySelector('#movie_player');

    if (player) {
      player.classList.remove('ypt-mini-source-hidden');
    }

    if (sourcePlayerStyle) {
      sourcePlayerStyle.remove();
      sourcePlayerStyle = null;
    }
  }

  // SUPPORT CHECK

  function isMiniPlayerSupported() {
    return (
      typeof window.documentPictureInPicture !== 'undefined' &&
      typeof window.documentPictureInPicture.requestWindow === 'function'
    );
  }

  // CREATE MINI / FLOATING PLAYER UI

  function createMiniPlayerUI(pipWindow) {
    const pipDocument = pipWindow.document;

    pipDocument.documentElement.innerHTML = '';

    const html = pipDocument.documentElement;

    html.innerHTML = `
      <head>

        <meta charset="UTF-8">

        <title>
          YouTube Power Tools
        </title>

        <style>
          ${getMiniPlayerCSS()}
        </style>

      </head>

      <body>

        <div id="ypt-mini-root">

          <!-- Floating Header -->

          <div id="ypt-floating-header">

            <div
              id="ypt-floating-title"
              title="YouTube Power Tools"
            >
              YouTube Power Tools
            </div>

            <div id="ypt-floating-actions">

              <button
                id="ypt-size-down"
                type="button"
                title="Decrease size"
              >
                −
              </button>

              <button
                id="ypt-size-up"
                type="button"
                title="Increase size"
              >
                +
              </button>

              <button
                id="ypt-mini-close-top"
                type="button"
                title="Close Mini Player"
              >
                ✕
              </button>

            </div>

          </div>

          <!-- Video -->

          <div id="ypt-mini-video-wrapper">

            <video
              id="ypt-mini-video"
              autoplay
              playsinline
              muted
            ></video>

            <div id="ypt-mini-loading">
              Connecting...
            </div>

          </div>

          <!-- Controls -->

          <div id="ypt-mini-controls">

            <button
              id="ypt-mini-play"
              type="button"
              title="Play / Pause"
            >
              ▶
            </button>

            <div
              id="ypt-mini-progress-container"
            >

              <input
                id="ypt-mini-progress"
                type="range"
                min="0"
                max="100"
                value="0"
                step="0.1"
              />

            </div>

            <span id="ypt-mini-time">
              0:00 / 0:00
            </span>

            <button
              id="ypt-mini-mute"
              type="button"
              title="Mute / Unmute"
            >
              🔊
            </button>

            <button
              id="ypt-mini-close"
              type="button"
              title="Close Mini Player"
            >
              ✕
            </button>

          </div>

          <!-- Video Title -->

          <div id="ypt-mini-title">
            YouTube Video
          </div>

        </div>

      </body>
    `;

    return {
      root: pipDocument.querySelector('#ypt-mini-root'),

      video: pipDocument.querySelector('#ypt-mini-video'),

      playButton: pipDocument.querySelector('#ypt-mini-play'),

      muteButton: pipDocument.querySelector('#ypt-mini-mute'),

      closeButton: pipDocument.querySelector('#ypt-mini-close'),

      closeTopButton: pipDocument.querySelector('#ypt-mini-close-top'),

      progress: pipDocument.querySelector('#ypt-mini-progress'),

      time: pipDocument.querySelector('#ypt-mini-time'),

      title: pipDocument.querySelector('#ypt-mini-title'),

      floatingTitle: pipDocument.querySelector('#ypt-floating-title'),

      sizeDown: pipDocument.querySelector('#ypt-size-down'),

      sizeUp: pipDocument.querySelector('#ypt-size-up'),

      loading: pipDocument.querySelector('#ypt-mini-loading'),
    };
  }

  // MINI / FLOATING PLAYER CSS

  function getMiniPlayerCSS() {
    return `
      * {
        box-sizing: border-box;
      }

      html,
      body {
        width: 100%;
        height: 100%;

        margin: 0;
        padding: 0;

        overflow: hidden;

        background: #000;

        font-family:
          Arial,
          Helvetica,
          sans-serif;
      }

      body {
        display: flex;

        align-items: stretch;
        justify-content: stretch;
      }

      #ypt-mini-root {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        background: #000;
        overflow: hidden;
      }
      
      // FLOATING HEADER
         
      #ypt-floating-header {
        flex-shrink: 0;
        height: 34px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 0 7px 0 10px;
        background: #151515;
        color: #fff;
        border-bottom: 1px solid #292929;
      }

      #ypt-floating-title {
        min-width: 0;
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 11px;
        font-weight: 600;
        color: #ddd;
      }

      #ypt-floating-actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      #ypt-floating-actions button {
        width: 25px;
        height: 24px;
        border: 0;
        border-radius: 5px;
        background: #292929;
        color: #fff;
        cursor: pointer;
        font-size: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      #ypt-floating-actions button:hover {
        background: #3b3b3b;
      }
      
      //  VIDEO

      #ypt-mini-video-wrapper {
        position: relative;
        flex: 1;
        min-height: 0;
        background: #000;
        overflow: hidden;
      }

      #ypt-mini-video {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
        background: #000;
      }

      #ypt-mini-loading {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fff;
        font-size: 13px;
        background:
          rgba(0, 0, 0, 0.35);
        pointer-events: none;
      }

      //  CONTROLS

      #ypt-mini-controls {
        flex-shrink: 0;
        height: 44px;
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 6px 8px;
        background: #181818;
        color: #fff;
      }

      #ypt-mini-controls button {
        width: 32px;
        height: 30px;
        flex-shrink: 0;
        border: 0;
        border-radius: 6px;
        background: #292929;
        color: #fff;
        cursor: pointer;
        font-size: 13px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition:
          background 0.15s ease,
          transform 0.1s ease;
      }

      #ypt-mini-controls button:hover {
        background: #3b3b3b;
      }

      #ypt-mini-controls button:active {
        transform: scale(0.94);
      }

      #ypt-mini-progress-container {
        flex: 1;
        min-width: 50px;
        display: flex;
        align-items: center;
      }

      #ypt-mini-progress {
        width: 100%;
        cursor: pointer;
      }

      #ypt-mini-time {
        min-width: 72px;
        color: #ddd;
        font-size: 11px;
        text-align: center;
        white-space: nowrap;
      }

      
      // TITLE
        
      #ypt-mini-title {
        flex-shrink: 0;
        height: 30px;
        display: flex;
        align-items: center;
        padding: 0 10px;
        background: #101010;
        color: #ddd;
        font-size: 11px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      @media (prefers-reduced-motion: reduce) {
        #ypt-mini-controls button {
          transition: none;
        }
      }
    `;
  }

  // FORMAT TIME

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) {
      return '0:00';
    }

    const hours = Math.floor(seconds / 3600);

    const minutes = Math.floor((seconds % 3600) / 60);

    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return (
        `${hours}:` +
        `${String(minutes).padStart(2, '0')}:` +
        `${String(secs).padStart(2, '0')}`
      );
    }

    return `${minutes}:` + `${String(secs).padStart(2, '0')}`;
  }

  // UPDATE PLAY BUTTON

  function updatePlayButton() {
    if (!miniVideo || !miniWindow) {
      return;
    }

    const button = miniWindow.document.querySelector('#ypt-mini-play');

    if (!button) {
      return;
    }

    button.textContent = sourceVideo?.paused ? '▶' : '⏸';
  }

  // UPDATE MUTE BUTTON

  function updateMuteButton() {
    if (!sourceVideo || !miniWindow) {
      return;
    }

    const button = miniWindow.document.querySelector('#ypt-mini-mute');

    if (!button) {
      return;
    }

    button.textContent = sourceVideo.muted ? '🔇' : '🔊';
  }

  // UPDATE PROGRESS

  function updateProgress() {
    if (!miniVideo || !miniWindow) {
      return;
    }

    const progress = miniWindow.document.querySelector('#ypt-mini-progress');

    const time = miniWindow.document.querySelector('#ypt-mini-time');

    if (!progress || !time) {
      return;
    }

    const duration = sourceVideo?.duration;

    const current = sourceVideo?.currentTime || 0;

    if (Number.isFinite(duration) && duration > 0) {
      progress.value = String((current / duration) * 100);
    } else {
      progress.value = '0';
    }

    time.textContent = `${formatTime(current)} / ` + `${formatTime(duration)}`;
  }

  // STOP SOURCE STREAM

  function stopSourceStream() {
    if (!sourceStream) {
      return;
    }

    try {
      sourceStream.getTracks().forEach((track) => {
        track.stop();
      });
    } catch {
      // Ignore.
    }

    sourceStream = null;
  }

  // CHANGE FLOATING WINDOW SIZE

  function changeWindowSize(direction) {
    if (!miniWindow || miniWindow.closed) {
      return;
    }

    const currentWidth = Number(miniWindow.outerWidth) || DEFAULT_WIDTH;

    const currentHeight = Number(miniWindow.outerHeight) || DEFAULT_HEIGHT;

    let newWidth =
      direction === 'up'
        ? currentWidth + RESIZE_STEP
        : currentWidth - RESIZE_STEP;

    let newHeight =
      direction === 'up'
        ? currentHeight + RESIZE_STEP
        : currentHeight - RESIZE_STEP;

    newWidth = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, newWidth));

    newHeight = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, newHeight));

    try {
      if (typeof miniWindow.resizeTo === 'function') {
        miniWindow.resizeTo(newWidth, newHeight);
      }
    } catch (error) {
      console.warn('[YPT Mini Player] Resize failed:', error);
    }
  }

  // CONNECT MINI VIDEO

  function connectMiniVideo() {
    if (!miniWindow || miniWindow.closed) {
      return false;
    }

    const video = getYouTubeVideo();

    if (!video) {
      return false;
    }

    try {
      if (typeof video.captureStream !== 'function') {
        throw new Error('captureStream() is not supported');
      }

      // Stop previous stream.
      stopSourceStream();

      sourceVideo = video;

      sourceStream = video.captureStream();

      miniVideo = miniWindow.document.querySelector('#ypt-mini-video');

      if (!miniVideo) {
        return false;
      }

      // The original YouTube video
      // remains the audio source.
      miniVideo.muted = true;

      miniVideo.srcObject = sourceStream;

      const loading = miniWindow.document.querySelector('#ypt-mini-loading');

      if (loading) {
        loading.style.display = 'none';
      }

      const title = miniWindow.document.querySelector('#ypt-mini-title');

      if (title) {
        title.textContent = getVideoTitle();
      }

      const floatingTitle = miniWindow.document.querySelector(
        '#ypt-floating-title',
      );

      if (floatingTitle) {
        floatingTitle.textContent = 'YouTube Power Tools';
      }

      // Hide the original YouTube player.
      hideOriginalPlayer();

      updateMuteButton();

      syncMiniVideo();

      return true;
    } catch (error) {
      console.error('[YPT Mini Player]', error);

      const loading = miniWindow.document.querySelector('#ypt-mini-loading');

      if (loading) {
        loading.style.display = 'flex';

        loading.textContent = 'Mini Player unavailable for this video';
      }

      return false;
    }
  }

  // SYNC MINI VIDEO

  async function syncMiniVideo() {
    if (!sourceVideo || !miniVideo) {
      return;
    }

    try {
      if (Math.abs(miniVideo.currentTime - sourceVideo.currentTime) > 0.5) {
        miniVideo.currentTime = sourceVideo.currentTime;
      }
    } catch {
      // Ignore live-stream timing errors.
    }

    try {
      miniVideo.playbackRate = sourceVideo.playbackRate;
    } catch {
      // Ignore.
    }

    // Keep captured Mini Player muted.
    miniVideo.muted = true;

    updatePlayButton();

    updateMuteButton();

    updateProgress();

    if (!sourceVideo.paused && miniVideo.paused) {
      try {
        await miniVideo.play();
      } catch (error) {
        console.warn('[YPT Mini Player] play failed:', error);
      }
    }

    if (sourceVideo.paused && !miniVideo.paused) {
      miniVideo.pause();
    }
  }

  // PLAY / PAUSE

  function togglePlay() {
    if (!sourceVideo) {
      return;
    }

    if (sourceVideo.paused) {
      sourceVideo.play().catch(() => {});
    } else {
      sourceVideo.pause();
    }

    updatePlayButton();
  }

  // MUTE

  function toggleMute() {
    if (!sourceVideo) {
      return;
    }

    sourceVideo.muted = !sourceVideo.muted;

    // Mini Player itself remains muted.
    if (miniVideo) {
      miniVideo.muted = true;
    }

    updateMuteButton();
  }

  // SEEK

  function seekFromProgress(value) {
    if (!sourceVideo) {
      return;
    }

    const duration = sourceVideo.duration;

    if (!Number.isFinite(duration) || duration <= 0) {
      return;
    }

    let percentage = Number(value) / 100;

    if (!Number.isFinite(percentage)) {
      return;
    }

    percentage = Math.max(0, Math.min(1, percentage));

    sourceVideo.currentTime = duration * percentage;

    updateProgress();
  }

  // SETUP MINI CONTROLS

  function setupMiniControls() {
    if (!miniWindow || !miniVideo) {
      return;
    }

    const pipDocument = miniWindow.document;

    const playButton = pipDocument.querySelector('#ypt-mini-play');

    const muteButton = pipDocument.querySelector('#ypt-mini-mute');

    const closeButton = pipDocument.querySelector('#ypt-mini-close');

    const closeTopButton = pipDocument.querySelector('#ypt-mini-close-top');

    const progress = pipDocument.querySelector('#ypt-mini-progress');

    const sizeDown = pipDocument.querySelector('#ypt-size-down');

    const sizeUp = pipDocument.querySelector('#ypt-size-up');

    playButton?.addEventListener('click', togglePlay);

    muteButton?.addEventListener('click', toggleMute);

    closeButton?.addEventListener('click', closeMiniPlayer);

    closeTopButton?.addEventListener('click', closeMiniPlayer);

    sizeDown?.addEventListener('click', () => {
      changeWindowSize('down');
    });

    sizeUp?.addEventListener('click', () => {
      changeWindowSize('up');
    });

    progress?.addEventListener('input', (event) => {
      seekFromProgress(event.target.value);
    });

    miniVideo.addEventListener('play', updatePlayButton);

    miniVideo.addEventListener('pause', updatePlayButton);

    miniVideo.addEventListener('timeupdate', updateProgress);

    miniVideo.addEventListener('loadedmetadata', updateProgress);

    miniWindow.addEventListener('pagehide', handleMiniWindowClosed, {
      once: true,
    });
  }

  // OPEN MINI / FLOATING PLAYER

  async function openMiniPlayer() {
    if (!isMiniPlayerSupported()) {
      console.warn(
        '[YPT Mini Player] ' + 'Document Picture-in-Picture is not supported.',
      );

      return false;
    }

    if (miniWindow && !miniWindow.closed) {
      return true;
    }

    const video = getYouTubeVideo();

    if (!video) {
      console.warn('[YPT Mini Player] YouTube video not found.');

      return false;
    }

    if (typeof video.captureStream !== 'function') {
      console.error('[YPT Mini Player] ' + 'captureStream() unavailable.');

      return false;
    }

    try {
      /*
       * IMPORTANT:
       *
       * requestWindow() should happen
       * directly from a user interaction.
       */

      miniWindow = await window.documentPictureInPicture.requestWindow({
        width: DEFAULT_WIDTH,

        height: DEFAULT_HEIGHT,

        disallowReturnToOpener: true,
      });

      miniPlayerOpen = true;

      const ui = createMiniPlayerUI(miniWindow);

      miniVideo = ui.video;

      sourceVideo = video;

      setupMiniControls();

      const connected = connectMiniVideo();

      if (!connected) {
        closeMiniPlayer();

        return false;
      }

      await syncMiniVideo();

      console.log('[YPT Mini Player] ' + 'Mini + Floating Player opened');

      return true;
    } catch (error) {
      console.error('[YPT Mini Player] Failed to open:', error);

      showOriginalPlayer();

      stopSourceStream();

      miniWindow = null;

      miniVideo = null;

      sourceVideo = null;

      miniPlayerOpen = false;

      return false;
    }
  }

  // CLOSE MINI / FLOATING PLAYER

  function closeMiniPlayer() {
    showOriginalPlayer();

    if (miniWindow && !miniWindow.closed) {
      try {
        miniWindow.close();
      } catch {
        // Ignore.
      }
    }

    handleMiniWindowClosed();
  }

  // HANDLE WINDOW CLOSED

  function handleMiniWindowClosed() {
    miniPlayerOpen = false;

    showOriginalPlayer();

    stopSourceStream();

    miniVideo = null;

    miniWindow = null;

    sourceVideo = null;
  }

  // TOGGLE

  async function toggleMiniPlayer() {
    if (miniWindow && !miniWindow.closed) {
      closeMiniPlayer();

      return false;
    }

    return openMiniPlayer();
  }

  // VIDEO REPLACEMENT DETECTION

  function monitorYouTubeVideo() {
    if (!miniPlayerOpen) {
      return;
    }

    if (!miniWindow || miniWindow.closed) {
      handleMiniWindowClosed();

      return;
    }

    const currentVideo = getYouTubeVideo();

    if (currentVideo && currentVideo !== sourceVideo) {
      console.log('[YPT Mini Player] ' + 'YouTube video changed.');

      const connected = connectMiniVideo();

      if (!connected) {
        return;
      }
    }

    // YouTube can rebuild the player
    // during SPA navigation.
    // Keep it hidden while Mini Player
    // is active.
    hideOriginalPlayer();

    syncMiniVideo();
  }

  // NAVIGATION

  function handleNavigation() {
    clearTimeout(navigationTimer);

    navigationTimer = setTimeout(() => {
      if (!miniPlayerOpen) {
        return;
      }

      const video = getYouTubeVideo();

      if (video && video !== sourceVideo) {
        const connected = connectMiniVideo();

        if (!connected) {
          return;
        }
      }

      hideOriginalPlayer();

      syncMiniVideo();
    }, 800);
  }

  // OBSERVE YOUTUBE

  function setupObserver() {
    if (videoObserver) {
      videoObserver.disconnect();
    }

    videoObserver = new MutationObserver(() => {
      handleNavigation();
    });

    if (document.documentElement) {
      videoObserver.observe(document.documentElement, {
        childList: true,
        subtree: true,
      });
    }
  }

  // SPA NAVIGATION HOOKS

  function setupNavigationHooks() {
    const originalPushState = history.pushState;

    history.pushState = function (...args) {
      const result = originalPushState.apply(this, args);

      handleNavigation();

      return result;
    };

    const originalReplaceState = history.replaceState;

    history.replaceState = function (...args) {
      const result = originalReplaceState.apply(this, args);

      handleNavigation();

      return result;
    };

    window.addEventListener('popstate', handleNavigation);

    window.addEventListener('yt-navigate-finish', handleNavigation);
  }

  // MESSAGE SUPPORT

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === 'YPT_TOGGLE_MINI_PLAYER') {
      toggleMiniPlayer()
        .then((opened) => {
          sendResponse({
            success: opened,
          });
        })
        .catch((error) => {
          console.error('[YPT Mini Player] Toggle error:', error);

          sendResponse({
            success: false,
          });
        });

      return true;
    }

    return false;
  });

  // PUBLIC API

  window.youtubePowerTools = {
    ...(window.youtubePowerTools || {}),

    openMiniPlayer,

    closeMiniPlayer,

    toggleMiniPlayer,

    isMiniPlayerVisible: () => Boolean(miniWindow && !miniWindow.closed),
  };

  // INITIALIZATION

  function initialize() {
    setupObserver();

    setupNavigationHooks();

    setInterval(monitorYouTubeVideo, 1000);

    console.log('YouTube Power Tools Mini + Floating Player ready');
  }

  initialize();
})();
