// ============================================================
// YouTube Power Tools - Custom Controls
// ============================================================

window.youtubePowerToolsLogger?.log('🎛️ YouTube Power Tools controls loaded!');

// ============================================================
// GLOBAL STATE
// ============================================================

let yptControls = null;
let yptCurrentPlayer = null;
let yptBookmarkPanel = null;
let yptQueuePanel = null;
let yptMoreMenu = null;

let yptSettings = null;
let yptQueueActionBusy = false;

// Performance
let yptPlayerObserver = null;
let yptControlMonitor = null;
let yptCurrentVideo = null;

// DOM cache
let yptSpeedDisplay = null;
let yptScreenshotButton = null;
let yptVideoToolsButton = null;
let yptBookmarkButton = null;
let yptQueueButton = null;
let yptMoreButton = null;

// Navigation
let yptNavigationListenerInitialized = false;
let yptNavigationTimer = null;
let yptLastNavigationVideoId = null;
let yptNavigationGeneration = 0;

// Player detection
let yptPlayerDetectionFrame = null;
let yptLastDetectedPlayer = null;
let yptLastDetectedVideoId = null;
let yptPlayerDetectionScheduled = false;

// Render cache
let yptBookmarkRenderKey = '';
let yptQueueRenderKey = '';

// Listener cleanup
let yptSettingsChangeListener = null;
let yptQueueUpdateListener = null;
let yptBookmarkUpdateListener = null;

// Speed display
let yptLastDisplayedSpeed = null;

// Initialization
let yptControlsInitialized = false;
let yptRetryTimer = null;

// ============================================================
// DEFAULT SETTINGS
// ============================================================

const YPT_DEFAULT_SETTINGS = {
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

// ============================================================
// SETTINGS
// ============================================================

function cloneDefaultSettings() {
  return JSON.parse(JSON.stringify(YPT_DEFAULT_SETTINGS));
}

function mergeSettings(stored) {
  const defaults = cloneDefaultSettings();

  if (!stored || typeof stored !== 'object') {
    return defaults;
  }

  return {
    ...defaults,
    ...stored,

    playback: {
      ...defaults.playback,
      ...(stored.playback || {}),
    },

    interface: {
      ...defaults.interface,
      ...(stored.interface || {}),
    },

    tools: {
      ...defaults.tools,
      ...(stored.tools || {}),
    },
  };
}

async function loadYPTSettings() {
  try {
    const result = await chrome.storage.local.get('youtubePowerToolsSettings');

    yptSettings = mergeSettings(result?.youtubePowerToolsSettings);

    window.youtubePowerToolsLogger?.log(
      '⚙️ Controls settings loaded:',
      yptSettings,
    );

    return yptSettings;
  } catch (error) {
    window.youtubePowerToolsLogger?.error('Failed to load settings:', error);

    yptSettings = cloneDefaultSettings();

    return yptSettings;
  }
}

function getCurrentSettings() {
  if (!yptSettings) {
    yptSettings = cloneDefaultSettings();
  }

  return yptSettings;
}

// ============================================================
// CURRENT VIDEO
// ============================================================

function getCurrentVideo() {
  const video = document.querySelector('video.html5-main-video');

  if (!video) {
    return null;
  }

  const src = video.currentSrc || video.src || '';

  let videoId = '';

  try {
    const url = new URL(window.location.href);

    videoId = url.searchParams.get('v') || '';

    if (!videoId && url.pathname.startsWith('/shorts/')) {
      videoId = url.pathname.split('/shorts/')[1]?.split('/')[0] || '';
    }

    if (!videoId && url.pathname.startsWith('/live/')) {
      videoId = url.pathname.split('/live/')[1]?.split('/')[0] || '';
    }
  } catch {
    videoId = '';
  }

  return {
    element: video,
    id: videoId,
    src,
  };
}

// ============================================================
// SPEED
// ============================================================

function getDefaultSpeed() {
  const settings = getCurrentSettings();

  const speed = Number(settings?.playback?.defaultSpeed);

  if (!Number.isFinite(speed) || speed <= 0) {
    return 1;
  }

  return speed;
}

function getCurrentSpeed() {
  if (!yptCurrentPlayer) {
    return 1;
  }

  const speed = Number(yptCurrentPlayer.playbackRate);

  return Number.isFinite(speed) && speed > 0 ? speed : 1;
}

function setPlaybackSpeed(speed) {
  if (!yptCurrentPlayer) {
    return;
  }

  const safeSpeed = Math.min(Math.max(Number(speed) || 1, 0.25), 4);

  if (yptCurrentPlayer.playbackRate !== safeSpeed) {
    yptCurrentPlayer.playbackRate = safeSpeed;
  }

  updateSpeedDisplay();
}

function increaseSpeed() {
  const current = getCurrentSpeed();

  setPlaybackSpeed(Math.min(current + 0.25, 4));
}

function decreaseSpeed() {
  const current = getCurrentSpeed();

  setPlaybackSpeed(Math.max(current - 0.25, 0.25));
}

function resetSpeed() {
  setPlaybackSpeed(getDefaultSpeed());
}

// ============================================================
// SPEED DISPLAY
// ============================================================

function updateSpeedDisplay() {
  if (!yptSpeedDisplay) {
    return;
  }

  const speed = getCurrentSpeed();

  if (speed === yptLastDisplayedSpeed) {
    return;
  }

  yptLastDisplayedSpeed = speed;

  yptSpeedDisplay.textContent = `${speed.toFixed(2)}x`;
}

// ============================================================
// HELPER - SAFE POWER TOOLS API
// ============================================================

function callPowerTool(functionName, ...args) {
  const api = window.youtubePowerTools;

  if (!api || typeof api !== 'object') {
    window.youtubePowerToolsLogger?.warn(
      `⚠️ YouTube Power Tools API unavailable: ${functionName}`,
    );

    return false;
  }

  const fn = api[functionName];

  if (typeof fn !== 'function') {
    window.youtubePowerToolsLogger?.warn(
      `⚠️ Function not available: ${functionName}`,
    );

    return false;
  }

  try {
    const result = fn(...args);

    if (result && typeof result.then === 'function') {
      result.catch((error) => {
        window.youtubePowerToolsLogger?.error(
          `❌ ${functionName} failed:`,
          error,
        );
      });
    }

    return true;
  } catch (error) {
    window.youtubePowerToolsLogger?.error(`❌ ${functionName} failed:`, error);

    return false;
  }
}

// ============================================================
// TOOLTIP MANAGEMENT
// ============================================================

function applyTooltipState(root = document) {
  const settings = getCurrentSettings();

  const buttons = root.querySelectorAll('[data-ypt-tooltip]');

  buttons.forEach((button) => {
    const tooltip = button.dataset.yptTooltip;

    if (!tooltip) {
      return;
    }

    if (settings.interface.tooltips) {
      button.title = tooltip;
    } else {
      button.removeAttribute('title');
    }
  });
}

function refreshButtonTooltips() {
  applyTooltipState(document);

  if (yptControls) {
    applyTooltipState(yptControls);
  }

  if (yptMoreMenu) {
    applyTooltipState(yptMoreMenu);
  }

  if (yptBookmarkPanel) {
    applyTooltipState(yptBookmarkPanel);
  }

  if (yptQueuePanel) {
    applyTooltipState(yptQueuePanel);
  }
}

// ============================================================
// SETTINGS → UI
// ============================================================

function applySettingsToUI() {
  const settings = getCurrentSettings();

  if (!yptControls) {
    return;
  }

  const shouldShowControls = settings.enabled && settings.interface.controlBar;

  if (shouldShowControls) {
    yptControls.classList.remove('ypt-controls-hidden');
  } else {
    yptControls.classList.add('ypt-controls-hidden');

    closeMoreMenu();
  }

  // Screenshot
  if (yptScreenshotButton) {
    yptScreenshotButton.style.display = settings.tools.screenshots
      ? ''
      : 'none';
  }

  // Bookmark
  if (yptBookmarkButton) {
    yptBookmarkButton.style.display = settings.tools.bookmarks ? '' : 'none';
  }

  // Queue
  if (yptQueueButton) {
    yptQueueButton.style.display = settings.tools.queue ? '' : 'none';
  }

  // Video tools
  if (yptVideoToolsButton) {
    yptVideoToolsButton.style.display = settings.tools.videoTools ? '' : 'none';
  }

  // Compact controls
  if (settings.interface.compactControls) {
    yptControls.classList.add('ypt-compact-controls');
  } else {
    yptControls.classList.remove('ypt-compact-controls');
  }

  // Tooltips
  if (settings.interface.tooltips) {
    yptControls.classList.remove('ypt-tooltips-disabled');
  } else {
    yptControls.classList.add('ypt-tooltips-disabled');
  }

  refreshMoreMenuVisibility();
  refreshButtonTooltips();
}

// ============================================================
// SETTINGS STORAGE LISTENER
// ============================================================

function setupSettingsListener() {
  if (yptSettingsChangeListener) {
    return;
  }

  yptSettingsChangeListener = (changes, areaName) => {
    if (areaName !== 'local' || !changes.youtubePowerToolsSettings) {
      return;
    }

    yptSettings = mergeSettings(changes.youtubePowerToolsSettings.newValue);

    window.youtubePowerToolsLogger?.log('⚙️ Settings changed:', yptSettings);

    applySettingsToUI();
    updateSpeedDisplay();
  };

  chrome.storage.onChanged.addListener(yptSettingsChangeListener);
}

// ============================================================
// PLAYER DETECTION
// ============================================================

function findYouTubePlayer() {
  const player = document.querySelector('#movie_player video.html5-main-video');

  if (player) {
    return player;
  }

  return document.querySelector('video.html5-main-video');
}

// ============================================================
// PLAYER DETECTION SCHEDULER
// ============================================================

function schedulePlayerDetection() {
  if (yptPlayerDetectionScheduled) {
    return;
  }

  yptPlayerDetectionScheduled = true;

  yptPlayerDetectionFrame = requestAnimationFrame(() => {
    yptPlayerDetectionScheduled = false;

    yptPlayerDetectionFrame = null;

    detectPlayerChanges();
  });
}

function detectPlayerChanges() {
  const player = findYouTubePlayer();

  if (!player) {
    return;
  }

  const video = getCurrentVideo();

  const videoId = video?.id || '';

  const playerChanged = player !== yptLastDetectedPlayer;

  const videoChanged = videoId !== yptLastDetectedVideoId;

  if (!playerChanged && !videoChanged) {
    return;
  }

  yptLastDetectedPlayer = player;
  yptLastDetectedVideoId = videoId;

  handlePlayerChanged(player, videoId);
}

// ============================================================
// PLAYER CHANGE
// ============================================================

function handlePlayerChanged(player, videoId) {
  if (
    yptCurrentPlayer === player &&
    yptCurrentVideo === videoId &&
    yptControls?.isConnected
  ) {
    return;
  }

  yptCurrentPlayer = player;
  yptCurrentVideo = videoId;

  yptLastDisplayedSpeed = null;

  closeMoreMenu();

  createControlBar(player);

  updateSpeedDisplay();
  applySettingsToUI();

  window.youtubePowerToolsLogger?.log(
    '🎬 YouTube player changed:',
    videoId || 'unknown',
  );

  startControlMonitor();
}

// ============================================================
// CREATE BUTTON
// ============================================================

function createButton(label, title, onClick, className = '') {
  const button = document.createElement('button');

  button.type = 'button';

  button.textContent = label;

  button.className = `ypt-control-button ${className}`.trim();

  // Store tooltip separately.
  button.dataset.yptTooltip = title;

  button.setAttribute('aria-label', title);

  const settings = getCurrentSettings();

  if (settings.interface.tooltips) {
    button.title = title;
  } else {
    button.removeAttribute('title');
  }

  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();

    try {
      onClick(event);
    } catch (error) {
      window.youtubePowerToolsLogger?.error('❌ Control button error:', error);
    }
  });

  return button;
}

// ============================================================
// CREATE MORE MENU
// ============================================================

function createMoreMenu() {
  if (yptMoreMenu && yptMoreMenu.isConnected) {
    return yptMoreMenu;
  }

  const menu = document.createElement('div');

  menu.id = 'ypt-more-menu';

  menu.className = 'ypt-more-menu';

  Object.assign(menu.style, {
    position: 'absolute',
    bottom: '52px',
    right: '0',
    minWidth: '190px',
    padding: '6px',
    background: 'rgba(15, 15, 15, 0.98)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    borderRadius: '8px',
    boxShadow: '0 8px 30px rgba(0,0,0,0.45)',
    zIndex: '1000000',
    display: 'none',
  });

  const addMenuButton = (label, title, action, visible = true, id = '') => {
    const button = document.createElement('button');

    button.type = 'button';

    button.textContent = label;

    button.dataset.yptTooltip = title;

    button.setAttribute('aria-label', title);

    if (getCurrentSettings().interface.tooltips) {
      button.title = title;
    }

    if (id) {
      button.dataset.menuId = id;
    }

    Object.assign(button.style, {
      display: visible ? 'block' : 'none',
      width: '100%',
      padding: '9px 10px',
      margin: '2px 0',
      border: '0',
      borderRadius: '6px',
      background: 'transparent',
      color: '#fff',
      textAlign: 'left',
      cursor: 'pointer',
      fontSize: '13px',
    });

    button.addEventListener('mouseenter', () => {
      button.style.background = 'rgba(255,255,255,0.12)';
    });

    button.addEventListener('mouseleave', () => {
      button.style.background = 'transparent';
    });

    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();

      try {
        action();
      } catch (error) {
        window.youtubePowerToolsLogger?.error(
          '❌ More menu action failed:',
          error,
        );
      }
    });

    menu.appendChild(button);

    return button;
  };

  // Screenshot
  addMenuButton(
    '📸 Screenshot',
    'Take screenshot',
    () => {
      callPowerTool('captureScreenshot');

      closeMoreMenu();
    },
    getCurrentSettings().tools.screenshots,
    'screenshot',
  );

  // Timestamp
  addMenuButton(
    '🔗 Copy timestamp',
    'Copy timestamp URL',
    () => {
      callPowerTool('copyTimestampUrl');

      closeMoreMenu();
    },
    true,
    'timestamp',
  );

  // Bookmark
  addMenuButton(
    '🔖 Add bookmark',
    'Bookmark current position',
    () => {
      callPowerTool('addBookmark');

      closeMoreMenu();
    },
    getCurrentSettings().tools.bookmarks,
    'add-bookmark',
  );

  // Queue
  addMenuButton(
    '📋 Add to queue',
    'Add current video to queue',
    () => {
      callPowerTool('addToQueue');

      closeMoreMenu();
    },
    getCurrentSettings().tools.queue,
    'add-queue',
  );

  // Bookmark panel
  addMenuButton(
    '📚 Open bookmarks',
    'Open bookmarks',
    () => {
      toggleBookmarkPanel();

      closeMoreMenu();
    },
    getCurrentSettings().tools.bookmarks,
    'open-bookmarks',
  );

  // Queue panel
  addMenuButton(
    '📋 Open queue',
    'Open queue',
    () => {
      toggleQueuePanel();

      closeMoreMenu();
    },
    getCurrentSettings().tools.queue,
    'open-queue',
  );

  // Video tools
  addMenuButton(
    '🎨 Video tools',
    'Open video tools',
    () => {
      callPowerTool('toggleVideoTools');

      closeMoreMenu();
    },
    getCurrentSettings().tools.videoTools,
    'video-tools',
  );

  // Reset speed
  addMenuButton(
    '1× Reset speed',
    'Reset playback speed',
    () => {
      resetSpeed();

      closeMoreMenu();
    },
    true,
    'reset-speed',
  );

  // Clear loop
  addMenuButton(
    '↻ Clear loop',
    'Clear A/B loop',
    () => {
      callPowerTool('clearLoop');

      closeMoreMenu();
    },
    true,
    'clear-loop',
  );

  // Previous frame
  addMenuButton(
    '⏮ Previous frame',
    'Previous frame',
    () => {
      callPowerTool('previousFrame');

      closeMoreMenu();
    },
    true,
    'previous-frame',
  );

  // Next frame
  addMenuButton(
    '⏭ Next frame',
    'Next frame',
    () => {
      callPowerTool('nextFrame');

      closeMoreMenu();
    },
    true,
    'next-frame',
  );

  document.addEventListener('click', handleMoreOutsideClick);

  const parent = yptControls || document.querySelector('#movie_player');

  if (parent) {
    parent.appendChild(menu);
  } else {
    document.body.appendChild(menu);
  }

  yptMoreMenu = menu;

  return menu;
}

function handleMoreOutsideClick(event) {
  if (!yptMoreMenu || !yptMoreMenu.isConnected) {
    return;
  }

  if (yptMoreMenu.contains(event.target)) {
    return;
  }

  if (yptMoreButton && yptMoreButton.contains(event.target)) {
    return;
  }

  closeMoreMenu();
}

function toggleMoreMenu() {
  const menu = createMoreMenu();

  const visible = menu.style.display !== 'none';

  if (visible) {
    closeMoreMenu();
  } else {
    refreshMoreMenuVisibility();

    menu.style.display = 'block';
  }
}

function closeMoreMenu() {
  if (!yptMoreMenu) {
    return;
  }

  yptMoreMenu.style.display = 'none';
}

function refreshMoreMenuVisibility() {
  if (!yptMoreMenu) {
    return;
  }

  const settings = getCurrentSettings();

  const buttonMap = {
    screenshot: settings.tools.screenshots,

    timestamp: true,

    'add-bookmark': settings.tools.bookmarks,

    'add-queue': settings.tools.queue,

    'open-bookmarks': settings.tools.bookmarks,

    'open-queue': settings.tools.queue,

    'video-tools': settings.tools.videoTools,

    'reset-speed': true,

    'clear-loop': true,

    'previous-frame': true,

    'next-frame': true,
  };

  Object.entries(buttonMap).forEach(([id, visible]) => {
    const button = yptMoreMenu.querySelector(`[data-menu-id="${id}"]`);

    if (!button) {
      return;
    }

    button.style.display = visible ? 'block' : 'none';
  });

  refreshButtonTooltips();
}

// ============================================================
// CREATE CONTROL BAR
// ============================================================

function createControlBar(player) {
  if (!player || !player.isConnected) {
    return;
  }

  if (yptControls) {
    yptControls.remove();

    yptControls = null;
  }

  if (yptMoreMenu) {
    yptMoreMenu.remove();

    yptMoreMenu = null;
  }

  const controls = document.createElement('div');

  controls.id = 'ypt-custom-control-bar';

  controls.className = 'ypt-control-bar';

  // ==========================================================
  // SPEED -
  // ==========================================================

  controls.appendChild(createButton('−', 'Decrease speed', decreaseSpeed));

  // ==========================================================
  // SPEED DISPLAY
  // ==========================================================

  const speedDisplay = document.createElement('span');

  speedDisplay.className = 'ypt-speed-display';

  speedDisplay.textContent = '1.00x';

  yptSpeedDisplay = speedDisplay;

  yptLastDisplayedSpeed = null;

  controls.appendChild(speedDisplay);

  // ==========================================================
  // SPEED +
  // ==========================================================

  controls.appendChild(createButton('+', 'Increase speed', increaseSpeed));

  // ==========================================================
  // RESET SPEED
  // ==========================================================

  controls.appendChild(createButton('1×', 'Reset speed', resetSpeed));

  // ==========================================================
  // LOOP A
  // ==========================================================

  controls.appendChild(
    createButton('A', 'Set loop start', () => {
      callPowerTool('setLoopStart');
    }),
  );

  // ==========================================================
  // LOOP B
  // ==========================================================

  controls.appendChild(
    createButton('B', 'Set loop end', () => {
      callPowerTool('setLoopEnd');
    }),
  );

  // ==========================================================
  // CLEAR LOOP
  // ==========================================================

  controls.appendChild(
    createButton('×', 'Clear loop', () => {
      callPowerTool('clearLoop');
    }),
  );

  // ==========================================================
  // PREVIOUS FRAME
  // ==========================================================

  controls.appendChild(
    createButton('‹', 'Previous frame', () => {
      callPowerTool('previousFrame');
    }),
  );

  // ==========================================================
  // NEXT FRAME
  // ==========================================================

  controls.appendChild(
    createButton('›', 'Next frame', () => {
      callPowerTool('nextFrame');
    }),
  );

  // ==========================================================
  // SCREENSHOT
  // ==========================================================

  const screenshotButton = createButton('📸', 'Take screenshot', () => {
    callPowerTool('captureScreenshot');
  });

  yptScreenshotButton = screenshotButton;

  controls.appendChild(screenshotButton);

  // ==========================================================
  // TIMESTAMP
  // ==========================================================

  controls.appendChild(
    createButton('🔗', 'Copy timestamp URL', () => {
      callPowerTool('copyTimestampUrl');
    }),
  );

  // ==========================================================
  // VIDEO TOOLS
  // ==========================================================

  const videoToolsButton = createButton('🎨', 'Video tools', () => {
    callPowerTool('toggleVideoTools');
  });

  yptVideoToolsButton = videoToolsButton;

  controls.appendChild(videoToolsButton);

  // ==========================================================
  // BOOKMARKS
  // ==========================================================

  const bookmarkButton = createButton('🔖', 'Bookmarks', () => {
    toggleBookmarkPanel();
  });

  yptBookmarkButton = bookmarkButton;

  controls.appendChild(bookmarkButton);

  // ==========================================================
  // QUEUE
  // ==========================================================

  const queueButton = createButton('📋', 'Queue', () => {
    toggleQueuePanel();
  });

  yptQueueButton = queueButton;

  controls.appendChild(queueButton);

  // ==========================================================
  // MORE
  // ==========================================================

  const moreButton = createButton(
    '⋮',
    'More tools',
    () => {
      toggleMoreMenu();
    },
    'ypt-more-button',
  );

  yptMoreButton = moreButton;

  controls.appendChild(moreButton);

  // ==========================================================
  // ADD TO YOUTUBE PLAYER
  // ==========================================================

  const moviePlayer = document.querySelector('#movie_player');

  const parent = moviePlayer || player.parentElement;

  if (!parent) {
    window.youtubePowerToolsLogger?.warn(
      '⚠️ Could not find YouTube player container',
    );

    return;
  }

  if (moviePlayer && getComputedStyle(moviePlayer).position === 'static') {
    moviePlayer.style.position = 'relative';
  }

  parent.appendChild(controls);

  yptControls = controls;

  // ==========================================================
  // INLINE FALLBACK STYLES
  // ==========================================================

  controls.style.position = 'absolute';

  controls.style.left = '50%';

  controls.style.bottom = '55px';

  controls.style.transform = 'translateX(-50%)';

  controls.style.zIndex = '999999';

  controls.style.alignItems = 'center';

  controls.style.gap = '4px';

  controls.style.padding = '6px 8px';

  controls.style.background = 'rgba(15, 15, 15, 0.95)';

  controls.style.border = '1px solid rgba(255, 255, 255, 0.15)';

  controls.style.borderRadius = '8px';

  controls.style.pointerEvents = 'auto';

  // ==========================================================
  // CREATE MORE MENU
  // ==========================================================

  createMoreMenu();

  window.youtubePowerToolsLogger?.log('✅ Custom control bar created');

  applySettingsToUI();

  updateSpeedDisplay();
}

// ============================================================
// BOOKMARK PANEL
// ============================================================

function createBookmarkPanel() {
  if (yptBookmarkPanel && yptBookmarkPanel.isConnected) {
    return yptBookmarkPanel;
  }

  const panel = document.createElement('div');

  panel.id = 'ypt-bookmark-panel';

  panel.className = 'ypt-popup-panel ypt-bookmark-panel';

  // ==========================================================
  // HEADER
  // ==========================================================

  const header = document.createElement('div');

  header.className = 'ypt-popup-header';

  // Title
  const title = document.createElement('div');

  title.className = 'ypt-popup-title';

  title.textContent = 'Bookmarks';

  // Header actions
  const headerActions = document.createElement('div');

  headerActions.className = 'ypt-popup-header-actions';

  // Add current video button
  const addButton = document.createElement('button');

  addButton.type = 'button';

  addButton.className = 'ypt-popup-add';

  addButton.textContent = '+';

  addButton.title = 'Add current video to bookmarks';

  addButton.setAttribute('aria-label', 'Add current video to bookmarks');

  addButton.addEventListener('click', async (event) => {
    event.preventDefault();
    event.stopPropagation();

    const success = callPowerTool('addBookmark');

    if (success) {
      yptBookmarkRenderKey = '';

      // Small delay so storage has time to update.
      setTimeout(() => {
        renderBookmarks();
      }, 100);
    }
  });

  // Close button
  const closeButton = document.createElement('button');

  closeButton.type = 'button';

  closeButton.className = 'ypt-popup-close';

  closeButton.textContent = '×';

  closeButton.title = 'Close bookmarks';

  closeButton.setAttribute('aria-label', 'Close bookmarks');

  closeButton.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();

    panel.style.display = 'none';
  });

  headerActions.appendChild(addButton);

  headerActions.appendChild(closeButton);

  header.appendChild(title);

  header.appendChild(headerActions);

  panel.appendChild(header);

  // ==========================================================
  // BOOKMARK LIST
  // ==========================================================

  const list = document.createElement('div');

  list.className = 'ypt-bookmark-list';

  list.addEventListener('click', handleBookmarkListClick);

  panel.appendChild(list);

  // ==========================================================
  // ADD TO PAGE
  // ==========================================================

  document.body.appendChild(panel);

  yptBookmarkPanel = panel;

  yptBookmarkRenderKey = '';

  return panel;
}

function handleBookmarkListClick(event) {
  const button = event.target.closest('[data-bookmark-action]');

  if (!button) {
    return;
  }

  const item = button.closest('[data-bookmark-id]');

  if (!item) {
    return;
  }

  const bookmark = item._yptBookmark;

  if (!bookmark) {
    return;
  }

  const action = button.dataset.bookmarkAction;

  if (action === 'jump') {
    jumpToBookmark(bookmark);

    return;
  }

  if (action === 'delete') {
    deleteBookmark(bookmark);
  }
}

function toggleBookmarkPanel() {
  const panel = createBookmarkPanel();

  const isVisible = panel.style.display === 'block';

  panel.style.display = isVisible ? 'none' : 'block';

  if (!isVisible) {
    yptBookmarkRenderKey = '';

    renderBookmarks();

    refreshButtonTooltips();
  }
}

function createBookmarkRenderKey(bookmarks) {
  if (!Array.isArray(bookmarks)) {
    return '__invalid__';
  }

  if (bookmarks.length === 0) {
    return '__empty__';
  }

  return bookmarks
    .map((bookmark) =>
      [bookmark.id, bookmark.videoId, bookmark.time, bookmark.title || ''].join(
        '|',
      ),
    )
    .join('||');
}

async function renderBookmarks() {
  const panel = createBookmarkPanel();

  const list = panel.querySelector('.ypt-bookmark-list');

  if (!list) {
    return;
  }

  let bookmarks = [];

  try {
    bookmarks = await window.youtubePowerTools?.getAllBookmarks?.();

    if (!Array.isArray(bookmarks)) {
      bookmarks = await window.youtubePowerTools?.getBookmarks?.();
    }
  } catch (error) {
    window.youtubePowerToolsLogger?.error('Failed to get bookmarks:', error);
  }

  const renderKey = createBookmarkRenderKey(bookmarks);

  if (renderKey === yptBookmarkRenderKey) {
    return;
  }

  yptBookmarkRenderKey = renderKey;

  list.replaceChildren();

  if (!Array.isArray(bookmarks) || bookmarks.length === 0) {
    const empty = document.createElement('div');

    empty.className = 'ypt-empty-state';

    empty.textContent = 'No bookmarks yet.';

    list.appendChild(empty);

    return;
  }

  bookmarks.forEach((bookmark) => {
    const item = document.createElement('div');

    item.className = 'ypt-bookmark-item';

    item.dataset.bookmarkId = bookmark.id;

    item._yptBookmark = bookmark;

    const info = document.createElement('div');

    info.className = 'ypt-bookmark-info';

    const bookmarkTitle = document.createElement('div');

    bookmarkTitle.className = 'ypt-bookmark-title';

    bookmarkTitle.textContent = bookmark.title || 'Untitled bookmark';

    const time = document.createElement('div');

    time.className = 'ypt-bookmark-time';

    time.textContent = formatTime(bookmark.time);

    info.appendChild(bookmarkTitle);

    info.appendChild(time);

    const actions = document.createElement('div');

    actions.className = 'ypt-bookmark-actions';

    // Jump
    const jumpButton = document.createElement('button');

    jumpButton.type = 'button';

    jumpButton.textContent = '▶';

    jumpButton.dataset.bookmarkAction = 'jump';

    jumpButton.dataset.yptTooltip = 'Jump to bookmark';

    jumpButton.setAttribute('aria-label', 'Jump to bookmark');

    // Delete
    const deleteButton = document.createElement('button');

    deleteButton.type = 'button';

    deleteButton.textContent = '×';

    deleteButton.dataset.bookmarkAction = 'delete';

    deleteButton.dataset.yptTooltip = 'Delete bookmark';

    deleteButton.setAttribute('aria-label', 'Delete bookmark');

    actions.appendChild(jumpButton);

    actions.appendChild(deleteButton);

    item.appendChild(info);

    item.appendChild(actions);

    list.appendChild(item);
  });

  refreshButtonTooltips();
}

function formatTime(seconds) {
  const value = Number(seconds);

  if (!Number.isFinite(value) || value < 0) {
    return '0:00';
  }

  const total = Math.floor(value);

  const minutes = Math.floor(total / 60);

  const remaining = total % 60;

  return `${minutes}:${String(remaining).padStart(2, '0')}`;
}

function jumpToBookmark(bookmark) {
  if (!bookmark) {
    return;
  }

  const videoId = bookmark.videoId;

  const time = Math.max(0, Number(bookmark.time) || 0);

  if (!videoId) {
    return;
  }

  const url = `https://www.youtube.com/watch?v=${encodeURIComponent(
    videoId,
  )}&t=${Math.floor(time)}s`;

  window.location.href = url;
}

async function deleteBookmark(bookmark) {
  if (!bookmark?.id) {
    return;
  }

  try {
    await window.youtubePowerTools?.removeBookmark?.(bookmark.id);

    yptBookmarkRenderKey = '';

    await renderBookmarks();
  } catch (error) {
    window.youtubePowerToolsLogger?.error('Failed to delete bookmark:', error);
  }
}

// ============================================================
// QUEUE PANEL
// ============================================================

function createQueuePanel() {
  if (yptQueuePanel && yptQueuePanel.isConnected) {
    return yptQueuePanel;
  }

  const panel = document.createElement('div');

  panel.id = 'ypt-queue-panel';

  panel.className = 'ypt-popup-panel ypt-queue-panel';

  // ==========================================================
  // HEADER
  // ==========================================================

  const header = document.createElement('div');

  header.className = 'ypt-popup-header';

  // Title
  const title = document.createElement('div');

  title.className = 'ypt-popup-title';

  title.textContent = 'Queue';

  // Header actions
  const headerActions = document.createElement('div');

  headerActions.className = 'ypt-popup-header-actions';

  // Add current video button
  const addButton = document.createElement('button');

  addButton.type = 'button';

  addButton.className = 'ypt-popup-add';

  addButton.textContent = '+';

  addButton.title = 'Add current video to queue';

  addButton.setAttribute('aria-label', 'Add current video to queue');

  addButton.addEventListener('click', async (event) => {
    event.preventDefault();
    event.stopPropagation();

    const success = callPowerTool('addToQueue');

    if (success) {
      yptQueueRenderKey = '';

      // Small delay so storage has time to update.
      setTimeout(() => {
        renderQueue();
      }, 100);
    }
  });

  // Close button
  const closeButton = document.createElement('button');

  closeButton.type = 'button';

  closeButton.className = 'ypt-popup-close';

  closeButton.textContent = '×';

  closeButton.title = 'Close queue';

  closeButton.setAttribute('aria-label', 'Close queue');

  closeButton.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();

    panel.style.display = 'none';
  });

  headerActions.appendChild(addButton);

  headerActions.appendChild(closeButton);

  header.appendChild(title);

  header.appendChild(headerActions);

  panel.appendChild(header);

  // ==========================================================
  // QUEUE LIST
  // ==========================================================

  const list = document.createElement('div');

  list.className = 'ypt-queue-list';

  list.addEventListener('click', handleQueueListClick);

  panel.appendChild(list);

  // ==========================================================
  // ADD TO PAGE
  // ==========================================================

  document.body.appendChild(panel);

  yptQueuePanel = panel;

  yptQueueRenderKey = '';

  return panel;
}

function handleQueueListClick(event) {
  const button = event.target.closest('[data-queue-action]');

  if (!button) {
    return;
  }

  const item = button.closest('[data-queue-id]');

  if (!item) {
    return;
  }

  const queueItem = item._yptQueueItem;

  if (!queueItem) {
    return;
  }

  const action = button.dataset.queueAction;

  if (action === 'play') {
    playQueueItem(queueItem);

    return;
  }

  if (action === 'delete') {
    deleteQueueItem(queueItem);

    return;
  }

  if (action === 'up') {
    moveQueueItem(queueItem, -1);

    return;
  }

  if (action === 'down') {
    moveQueueItem(queueItem, 1);
  }
}

function toggleQueuePanel() {
  const panel = createQueuePanel();

  const isVisible = panel.style.display === 'block';

  panel.style.display = isVisible ? 'none' : 'block';

  if (!isVisible) {
    yptQueueRenderKey = '';

    renderQueue();

    refreshButtonTooltips();
  }
}

function createQueueRenderKey(queue) {
  if (!Array.isArray(queue)) {
    return '__invalid__';
  }

  if (queue.length === 0) {
    return '__empty__';
  }

  return queue
    .map((item, index) =>
      [index, item.id, item.videoId, item.title || '', item.url || ''].join(
        '|',
      ),
    )
    .join('||');
}

async function renderQueue() {
  const panel = createQueuePanel();

  const list = panel.querySelector('.ypt-queue-list');

  if (!list) {
    return;
  }

  let queue = [];

  try {
    queue = await window.youtubePowerTools?.getQueue?.();
  } catch (error) {
    window.youtubePowerToolsLogger?.error('Failed to get queue:', error);
  }

  const renderKey = createQueueRenderKey(queue);

  if (renderKey === yptQueueRenderKey) {
    return;
  }

  yptQueueRenderKey = renderKey;

  list.replaceChildren();

  if (!Array.isArray(queue) || queue.length === 0) {
    const empty = document.createElement('div');

    empty.className = 'ypt-empty-state';

    empty.textContent = 'Queue is empty.';

    list.appendChild(empty);

    return;
  }

  queue.forEach((queueItem, index) => {
    const item = document.createElement('div');

    item.className = 'ypt-queue-item';

    item.dataset.queueId = queueItem.id;

    item._yptQueueItem = queueItem;

    const title = document.createElement('div');

    title.className = 'ypt-queue-title';

    title.textContent = queueItem.title || 'Untitled video';

    const actions = document.createElement('div');

    actions.className = 'ypt-queue-actions';

    // ========================================================
    // MOVE UP
    // ========================================================

    const upButton = document.createElement('button');

    upButton.type = 'button';

    upButton.textContent = '↑';

    upButton.dataset.queueAction = 'up';

    upButton.dataset.yptTooltip = 'Move up';

    upButton.setAttribute('aria-label', 'Move up');

    if (index === 0) {
      upButton.disabled = true;
    }

    // ========================================================
    // MOVE DOWN
    // ========================================================

    const downButton = document.createElement('button');

    downButton.type = 'button';

    downButton.textContent = '↓';

    downButton.dataset.queueAction = 'down';

    downButton.dataset.yptTooltip = 'Move down';

    downButton.setAttribute('aria-label', 'Move down');

    if (index === queue.length - 1) {
      downButton.disabled = true;
    }

    // ========================================================
    // PLAY
    // ========================================================

    const playButton = document.createElement('button');

    playButton.type = 'button';

    playButton.textContent = '▶';

    playButton.dataset.queueAction = 'play';

    playButton.dataset.yptTooltip = 'Play video';

    playButton.setAttribute('aria-label', 'Play video');

    // ========================================================
    // DELETE
    // ========================================================

    const deleteButton = document.createElement('button');

    deleteButton.type = 'button';

    deleteButton.textContent = '×';

    deleteButton.dataset.queueAction = 'delete';

    deleteButton.dataset.yptTooltip = 'Remove from queue';

    deleteButton.setAttribute('aria-label', 'Remove from queue');

    actions.appendChild(upButton);

    actions.appendChild(downButton);

    actions.appendChild(playButton);

    actions.appendChild(deleteButton);

    item.appendChild(title);

    item.appendChild(actions);

    list.appendChild(item);
  });

  refreshButtonTooltips();
}

// ============================================================
// PLAY QUEUE ITEM
// ============================================================

function playQueueItem(queueItem) {
  if (!queueItem) {
    return;
  }

  if (queueItem.url) {
    window.location.href = queueItem.url;

    return;
  }

  if (queueItem.videoId) {
    window.location.href = `https://www.youtube.com/watch?v=${encodeURIComponent(
      queueItem.videoId,
    )}`;
  }
}

// ============================================================
// MOVE QUEUE ITEM
// ============================================================

async function moveQueueItem(queueItem, direction) {
  if (!queueItem?.id) {
    return;
  }

  if (yptQueueActionBusy) {
    return;
  }

  const safeDirection = Number(direction);

  if (safeDirection !== -1 && safeDirection !== 1) {
    return;
  }

  yptQueueActionBusy = true;

  try {
    const api = window.youtubePowerTools;

    if (typeof api?.moveQueueItem === 'function') {
      await api.moveQueueItem(queueItem.id, safeDirection);
    } else {
      window.youtubePowerToolsLogger?.warn('moveQueueItem API is unavailable');
    }

    yptQueueRenderKey = '';

    await renderQueue();
  } catch (error) {
    window.youtubePowerToolsLogger?.error('Failed to move queue item:', error);
  } finally {
    yptQueueActionBusy = false;
  }
}

// ============================================================
// DELETE QUEUE ITEM
// ============================================================

async function deleteQueueItem(queueItem) {
  if (!queueItem?.id) {
    return;
  }

  if (yptQueueActionBusy) {
    return;
  }

  yptQueueActionBusy = true;

  try {
    await window.youtubePowerTools?.removeFromQueue?.(queueItem.id);

    yptQueueRenderKey = '';

    await renderQueue();
  } catch (error) {
    window.youtubePowerToolsLogger?.error(
      'Failed to remove queue item:',
      error,
    );
  } finally {
    yptQueueActionBusy = false;
  }
}

// ============================================================
// QUEUE UPDATE LISTENER
// ============================================================

function setupQueueUpdates() {
  if (yptQueueUpdateListener) {
    return;
  }

  yptQueueUpdateListener = () => {
    yptQueueRenderKey = '';

    if (
      yptQueuePanel &&
      yptQueuePanel.isConnected &&
      yptQueuePanel.style.display === 'block'
    ) {
      renderQueue();
    }
  };

  window.addEventListener('ypt:queue-updated', yptQueueUpdateListener);
}

// ============================================================
// BOOKMARK UPDATE LISTENER
// ============================================================

function setupBookmarkUpdates() {
  if (yptBookmarkUpdateListener) {
    return;
  }

  yptBookmarkUpdateListener = () => {
    yptBookmarkRenderKey = '';

    if (
      yptBookmarkPanel &&
      yptBookmarkPanel.isConnected &&
      yptBookmarkPanel.style.display === 'block'
    ) {
      renderBookmarks();
    }
  };

  window.addEventListener('ypt:bookmarks-updated', yptBookmarkUpdateListener);
}

// ============================================================
// PLAYER OBSERVER
// ============================================================

function isRelevantPlayerNode(node) {
  if (!node || node.nodeType !== Node.ELEMENT_NODE) {
    return false;
  }

  if (node.matches?.('video, #movie_player, ytd-player, #player')) {
    return true;
  }

  return Boolean(node.querySelector?.('video.html5-main-video, #movie_player'));
}

function observeYouTubePlayer() {
  if (yptPlayerObserver) {
    return;
  }

  if (!document.body) {
    return;
  }

  yptPlayerObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== 'childList') {
        continue;
      }

      let relevant = false;

      for (const node of mutation.addedNodes) {
        if (isRelevantPlayerNode(node)) {
          relevant = true;
          break;
        }
      }

      if (!relevant) {
        for (const node of mutation.removedNodes) {
          if (isRelevantPlayerNode(node)) {
            relevant = true;
            break;
          }
        }
      }

      if (relevant) {
        schedulePlayerDetection();
        break;
      }
    }
  });

  yptPlayerObserver.observe(document.body, {
    childList: true,
    subtree: true,
  });

  schedulePlayerDetection();
}

// ============================================================
// CONTROL MONITOR
// ============================================================

function startControlMonitor() {
  if (yptControlMonitor) {
    clearInterval(yptControlMonitor);

    yptControlMonitor = null;
  }

  if (!yptCurrentPlayer) {
    return;
  }

  yptControlMonitor = setInterval(() => {
    if (!yptCurrentPlayer || !yptCurrentPlayer.isConnected) {
      return;
    }

    const video = getCurrentVideo();

    if (!video) {
      return;
    }

    const videoId = video.id || '';

    if (videoId !== yptCurrentVideo) {
      yptCurrentVideo = videoId;

      yptLastDetectedVideoId = videoId;

      yptLastDisplayedSpeed = null;

      if (!yptControls || !yptControls.isConnected) {
        createControlBar(yptCurrentPlayer);
      }
    }

    updateSpeedDisplay();
  }, 1000);
}

// ============================================================
// YOUTUBE NAVIGATION
// ============================================================

function handleYouTubeNavigation() {
  yptNavigationGeneration += 1;

  const generation = yptNavigationGeneration;

  if (yptNavigationTimer) {
    clearTimeout(yptNavigationTimer);
  }

  yptNavigationTimer = setTimeout(() => {
    if (generation !== yptNavigationGeneration) {
      return;
    }

    const video = getCurrentVideo();

    if (!video) {
      schedulePlayerDetection();
      return;
    }

    const videoId = video.id || '';

    const videoChanged = videoId !== yptLastNavigationVideoId;

    if (videoChanged) {
      yptLastNavigationVideoId = videoId;

      yptCurrentVideo = videoId;

      yptLastDetectedVideoId = videoId;
    }

    schedulePlayerDetection();
  }, 150);
}

// ============================================================
// NAVIGATION LISTENER
// ============================================================

function setupNavigationListener() {
  if (yptNavigationListenerInitialized) {
    return;
  }

  yptNavigationListenerInitialized = true;

  document.addEventListener('yt-navigate-finish', handleYouTubeNavigation, {
    passive: true,
  });
}

// ============================================================
// START CONTROLS
// ============================================================

function startControls() {
  setupNavigationListener();

  const initialize = () => {
    const player = findYouTubePlayer();

    if (!player) {
      return;
    }

    if (yptCurrentPlayer === player && yptControls && yptControls.isConnected) {
      applySettingsToUI();

      return;
    }

    yptCurrentPlayer = player;

    yptLastDetectedPlayer = player;

    createControlBar(player);

    updateSpeedDisplay();
    applySettingsToUI();

    startControlMonitor();
  };

  initialize();

  if (!yptRetryTimer) {
    yptRetryTimer = setInterval(() => {
      initialize();

      schedulePlayerDetection();
    }, 1000);
  }
}

// ============================================================
// CLEANUP
// ============================================================

function cleanupControls() {
  if (yptRetryTimer) {
    clearInterval(yptRetryTimer);

    yptRetryTimer = null;
  }

  if (yptControlMonitor) {
    clearInterval(yptControlMonitor);

    yptControlMonitor = null;
  }

  if (yptNavigationTimer) {
    clearTimeout(yptNavigationTimer);

    yptNavigationTimer = null;
  }

  if (yptPlayerDetectionFrame) {
    cancelAnimationFrame(yptPlayerDetectionFrame);

    yptPlayerDetectionFrame = null;
  }

  if (yptPlayerObserver) {
    yptPlayerObserver.disconnect();

    yptPlayerObserver = null;
  }

  if (yptSettingsChangeListener) {
    chrome.storage.onChanged.removeListener(yptSettingsChangeListener);

    yptSettingsChangeListener = null;
  }

  if (yptQueueUpdateListener) {
    window.removeEventListener('ypt:queue-updated', yptQueueUpdateListener);

    yptQueueUpdateListener = null;
  }

  if (yptBookmarkUpdateListener) {
    window.removeEventListener(
      'ypt:bookmarks-updated',
      yptBookmarkUpdateListener,
    );

    yptBookmarkUpdateListener = null;
  }

  document.removeEventListener('click', handleMoreOutsideClick);

  if (yptNavigationListenerInitialized) {
    document.removeEventListener('yt-navigate-finish', handleYouTubeNavigation);

    yptNavigationListenerInitialized = false;
  }

  if (yptControls) {
    yptControls.remove();

    yptControls = null;
  }

  if (yptMoreMenu) {
    yptMoreMenu.remove();

    yptMoreMenu = null;
  }

  if (yptBookmarkPanel) {
    yptBookmarkPanel.remove();

    yptBookmarkPanel = null;
  }

  if (yptQueuePanel) {
    yptQueuePanel.remove();

    yptQueuePanel = null;
  }

  yptCurrentPlayer = null;

  yptCurrentVideo = null;

  yptLastDetectedPlayer = null;

  yptLastDetectedVideoId = null;

  yptPlayerDetectionScheduled = false;

  yptBookmarkRenderKey = '';

  yptQueueRenderKey = '';

  yptLastDisplayedSpeed = null;

  yptSpeedDisplay = null;

  yptScreenshotButton = null;

  yptVideoToolsButton = null;

  yptBookmarkButton = null;

  yptQueueButton = null;

  yptMoreButton = null;

  yptControlsInitialized = false;
}

// ============================================================
// EXPOSE CLEANUP
// ============================================================

window.youtubePowerToolsCleanup = cleanupControls;

// ============================================================
// INITIALIZATION
// ============================================================

async function initializeControls() {
  if (yptControlsInitialized) {
    return;
  }

  yptControlsInitialized = true;

  await loadYPTSettings();

  setupSettingsListener();
  setupQueueUpdates();
  setupBookmarkUpdates();

  startControls();
  observeYouTubePlayer();

  window.youtubePowerToolsLogger?.log('🎛️ Custom control system started');

  updateSpeedDisplay();
}

initializeControls();
