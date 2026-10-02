console.log('🎛️ YouTube Power Tools controls loaded!');

let yptControls = null;
let yptCurrentPlayer = null;
let yptBookmarkPanel = null;
let yptQueuePanel = null;
let yptSettings = null;

// SETTINGS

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

function cloneDefaultSettings() {
  return JSON.parse(JSON.stringify(YPT_DEFAULT_SETTINGS));
}

function mergeSettings(base, updates) {
  const result = cloneDefaultSettings();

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

async function loadYPTSettings() {
  try {
    if (
      window.youtubePowerTools &&
      typeof window.youtubePowerTools.getSettings === 'function'
    ) {
      yptSettings = await window.youtubePowerTools.getSettings();
    } else {
      const result = await chrome.storage.local.get(
        'youtubePowerToolsSettings',
      );

      yptSettings = mergeSettings(
        YPT_DEFAULT_SETTINGS,
        result.youtubePowerToolsSettings,
      );
    }
  } catch (error) {
    console.error('❌ Failed to load YPT settings:', error);

    yptSettings = cloneDefaultSettings();
  }

  applySettingsToUI();

  return yptSettings;
}

function getCurrentSettings() {
  return yptSettings || cloneDefaultSettings();
}

// DEFAULT SPEED

function getConfiguredDefaultSpeed() {
  const speed = Number(getCurrentSettings()?.playback?.defaultSpeed);

  if (!Number.isFinite(speed)) {
    return 1;
  }

  return Math.min(16, Math.max(0.25, speed));
}

function applyDefaultSpeed(video = null) {
  const targetVideo = video || document.querySelector('video');

  if (!targetVideo) {
    return;
  }

  const settings = getCurrentSettings();

  if (settings.enabled === false) {
    return;
  }

  /*
   * Remember Speed ON:
   *
   * content.js is responsible for restoring
   * the saved globalSpeed.
   */
  if (settings.playback?.rememberSpeed !== false) {
    return;
  }

  const speed = getConfiguredDefaultSpeed();

  try {
    targetVideo.playbackRate = speed;

    console.log(`⚡ Default speed applied: ${speed}x`);

    updateSpeedDisplay();
  } catch (error) {
    console.warn('⚠️ Unable to apply default speed:', error);
  }
}

function applyDefaultSpeedToCurrentVideo() {
  const video = document.querySelector('video');

  if (!video) {
    return;
  }

  applyDefaultSpeed(video);
}

// SETTINGS → UI

function applySettingsToUI() {
  const settings = getCurrentSettings();

  // CONTROL BAR VISIBILITY

  if (yptControls && yptControls.isConnected) {
    const shouldHideControlBar =
      settings.enabled === false || settings.interface?.controlBar === false;

    /*
     * Use CSS class instead of inline display because
     * controls.css uses display:flex !important.
     */
    yptControls.classList.toggle('ypt-controls-hidden', shouldHideControlBar);
  }

  // EXTENSION DISABLED

  if (settings.enabled === false) {
    if (yptBookmarkPanel) {
      yptBookmarkPanel.style.display = 'none';
    }

    if (yptQueuePanel) {
      yptQueuePanel.style.display = 'none';
    }

    const videoToolsPanel = document.querySelector('.ypt-video-tools');

    if (videoToolsPanel) {
      videoToolsPanel.style.display = 'none';
    }

    return;
  }

  // CONTROL BAR SETTINGS

  if (yptControls && yptControls.isConnected) {
    applyCompactControls();
    applyTooltipSetting();
    applyToolVisibility();
  }

  // QUEUE

  if (settings.tools?.queue === false) {
    if (yptQueuePanel) {
      yptQueuePanel.style.display = 'none';
    }
  }

  // BOOKMARKS

  if (settings.tools?.bookmarks === false) {
    if (yptBookmarkPanel) {
      yptBookmarkPanel.style.display = 'none';
    }
  }

  // VIDEO TOOLS

  if (settings.tools?.videoTools === false) {
    const videoToolsPanel = document.querySelector('.ypt-video-tools');

    if (videoToolsPanel) {
      videoToolsPanel.style.display = 'none';
    }
  }

  // DEFAULT SPEED

  applyDefaultSpeedToCurrentVideo();
}

function applyCompactControls() {
  if (!yptControls) {
    return;
  }

  const compact = getCurrentSettings().interface?.compactControls === true;

  yptControls.classList.toggle('ypt-compact-controls', compact);
}

function applyTooltipSetting() {
  if (!yptControls) {
    return;
  }

  const enabled = getCurrentSettings().interface?.tooltips !== false;

  yptControls.classList.toggle('ypt-tooltips-disabled', !enabled);
}

function applyToolVisibility() {
  if (!yptControls) {
    return;
  }

  const settings = getCurrentSettings();

  const screenshotButton = yptControls.querySelector('.ypt-screenshot-button');

  const videoToolsButton = yptControls.querySelector('.ypt-video-tools-toggle');

  const bookmarkButton = yptControls.querySelector('.ypt-bookmark-button');

  const queueButton = yptControls.querySelector('.ypt-queue-button');

  if (screenshotButton) {
    screenshotButton.style.display =
      settings.tools?.screenshots === false ? 'none' : '';
  }

  if (videoToolsButton) {
    videoToolsButton.style.display =
      settings.tools?.videoTools === false ? 'none' : '';
  }

  if (bookmarkButton) {
    bookmarkButton.style.display =
      settings.tools?.bookmarks === false ? 'none' : '';
  }

  if (queueButton) {
    queueButton.style.display = settings.tools?.queue === false ? 'none' : '';
  }
}

// STORAGE SETTINGS LISTENER

function observeSettingsChanges() {
  if (!chrome.storage || !chrome.storage.onChanged) {
    return;
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes.youtubePowerToolsSettings) {
      return;
    }

    const newSettings = changes.youtubePowerToolsSettings.newValue;

    yptSettings = mergeSettings(YPT_DEFAULT_SETTINGS, newSettings);

    console.log('⚙️ Settings updated from popup:', yptSettings);

    applySettingsToUI();

    /*
     * When Remember Speed is OFF, immediately apply
     * the configured Default Speed.
     */
    if (yptSettings.enabled && yptSettings.playback?.rememberSpeed === false) {
      applyDefaultSpeedToCurrentVideo();
    }
  });

  console.log('👂 Settings change listener started');
}

// PLAYER

function findYouTubePlayer() {
  return document.querySelector('.html5-video-player');
}

// BUTTON

function createButton(text, tooltip, className = '') {
  const button = document.createElement('button');

  button.type = 'button';
  button.className = `ypt-control-button ${className}`;
  button.textContent = text;
  button.dataset.tooltip = tooltip;

  return button;
}

// CONTROL BAR

function createControlBar() {
  const player = findYouTubePlayer();

  if (!player) {
    return null;
  }

  const settings = getCurrentSettings();

  if (settings.enabled === false) {
    return null;
  }

  if (settings.interface?.controlBar === false) {
    return null;
  }

  // REUSE EXISTING CONTROL BAR

  if (yptControls && yptControls.isConnected && player.contains(yptControls)) {
    yptControls.classList.remove('ypt-controls-hidden');

    applySettingsToUI();

    return yptControls;
  }

  yptControls = null;

  // FIND EXISTING BAR INSIDE PLAYER

  const existing = player.querySelector('.ypt-control-bar');

  if (existing) {
    yptControls = existing;
    yptCurrentPlayer = player;

    yptControls.classList.remove('ypt-controls-hidden');

    applySettingsToUI();
    updateSpeedDisplay();

    return existing;
  }

  // CREATE BAR

  const bar = document.createElement('div');

  bar.className = 'ypt-control-bar';

  // SPEED

  const speedDown = createButton('−', 'Decrease speed');

  speedDown.addEventListener('click', () => {
    if (
      window.youtubePowerTools &&
      typeof window.youtubePowerTools.decreaseSpeed === 'function'
    ) {
      window.youtubePowerTools.decreaseSpeed();

      updateSpeedDisplay();
    }
  });

  const speedDisplay = document.createElement('span');

  speedDisplay.className = 'ypt-speed-display';
  speedDisplay.textContent = '1x';
  speedDisplay.dataset.tooltip = 'Current playback speed';

  const speedUp = createButton('+', 'Increase speed');

  speedUp.addEventListener('click', () => {
    if (
      window.youtubePowerTools &&
      typeof window.youtubePowerTools.increaseSpeed === 'function'
    ) {
      window.youtubePowerTools.increaseSpeed();

      updateSpeedDisplay();
    }
  });

  const speedReset = createButton('1×', 'Reset speed');

  speedReset.addEventListener('click', () => {
    if (
      window.youtubePowerTools &&
      typeof window.youtubePowerTools.resetSpeed === 'function'
    ) {
      window.youtubePowerTools.resetSpeed();
    }

    /*
     * When Remember Speed is OFF, reset to the
     * configured Default Speed.
     */
    if (getCurrentSettings().playback?.rememberSpeed === false) {
      applyDefaultSpeedToCurrentVideo();
    }

    updateSpeedDisplay();
  });

  // LOOP

  const separator1 = document.createElement('span');

  separator1.className = 'ypt-separator';

  const loopA = createButton('A', 'Set loop start', 'ypt-loop-button');

  loopA.addEventListener('click', () => {
    if (
      window.youtubePowerTools &&
      typeof window.youtubePowerTools.setLoopStart === 'function'
    ) {
      window.youtubePowerTools.setLoopStart();

      loopA.classList.add('a-set');
    }
  });

  const loopB = createButton('B', 'Set loop end', 'ypt-loop-button');

  loopB.addEventListener('click', () => {
    if (
      window.youtubePowerTools &&
      typeof window.youtubePowerTools.setLoopEnd === 'function'
    ) {
      window.youtubePowerTools.setLoopEnd();

      loopB.classList.add('b-set');
    }
  });

  const loopClear = createButton('×', 'Clear loop', 'ypt-loop-button');

  loopClear.addEventListener('click', () => {
    if (
      window.youtubePowerTools &&
      typeof window.youtubePowerTools.clearLoop === 'function'
    ) {
      window.youtubePowerTools.clearLoop();

      loopA.classList.remove('a-set');
      loopB.classList.remove('b-set');
    }
  });

  // FRAME CONTROLS

  const separator2 = document.createElement('span');

  separator2.className = 'ypt-separator';

  const previousFrame = createButton('‹', 'Previous frame');

  previousFrame.addEventListener('click', () => {
    if (
      window.youtubePowerTools &&
      typeof window.youtubePowerTools.previousFrame === 'function'
    ) {
      window.youtubePowerTools.previousFrame();
    }
  });

  const nextFrame = createButton('›', 'Next frame');

  nextFrame.addEventListener('click', () => {
    if (
      window.youtubePowerTools &&
      typeof window.youtubePowerTools.nextFrame === 'function'
    ) {
      window.youtubePowerTools.nextFrame();
    }
  });

  // SCREENSHOT

  const separator3 = document.createElement('span');

  separator3.className = 'ypt-separator';

  const screenshotButton = createButton(
    '📸',
    'Screenshot',
    'ypt-screenshot-button',
  );

  screenshotButton.addEventListener('click', () => {
    if (
      window.youtubePowerTools &&
      typeof window.youtubePowerTools.captureScreenshot === 'function'
    ) {
      window.youtubePowerTools.captureScreenshot();
    }
  });

  // TIMESTAMP

  const timestampButton = createButton(
    '🔗',
    'Copy timestamp link',
    'ypt-timestamp-button',
  );

  timestampButton.addEventListener('click', async () => {
    if (
      window.youtubePowerTools &&
      typeof window.youtubePowerTools.copyTimestampUrl === 'function'
    ) {
      await window.youtubePowerTools.copyTimestampUrl();
    }
  });

  // VIDEO TOOLS

  const videoToolsToggle = createButton(
    '🎨',
    'Video tools',
    'ypt-video-tools-toggle',
  );

  videoToolsToggle.addEventListener('click', () => {
    if (getCurrentSettings().tools?.videoTools === false) {
      return;
    }

    let panel = document.querySelector('.ypt-video-tools');

    if (!panel) {
      console.log('🎨 Creating video tools panel...');

      if (typeof createVideoToolsPanel === 'function') {
        panel = createVideoToolsPanel();
      }
    }

    if (!panel) {
      console.log('⚠️ Unable to create video tools panel');

      return;
    }

    const isHidden = getComputedStyle(panel).display === 'none';

    panel.style.display = isHidden ? 'flex' : 'none';

    console.log(isHidden ? '🎨 Video tools opened' : '🎨 Video tools closed');
  });

  // BOOKMARK

  const bookmarkButton = createButton('🔖', 'Bookmarks', 'ypt-bookmark-button');

  bookmarkButton.addEventListener('click', () => {
    if (getCurrentSettings().tools?.bookmarks === false) {
      return;
    }

    toggleBookmarkPanel();
  });

  // QUEUE

  const queueButton = createButton('📋', 'Queue', 'ypt-queue-button');

  queueButton.addEventListener('click', () => {
    if (getCurrentSettings().tools?.queue === false) {
      return;
    }

    toggleQueuePanel();
  });

  // APPEND CONTROLS

  bar.append(
    speedDown,
    speedDisplay,
    speedUp,
    speedReset,

    separator1,

    loopA,
    loopB,
    loopClear,

    separator2,

    previousFrame,
    nextFrame,

    separator3,

    screenshotButton,
    timestampButton,
    videoToolsToggle,
    bookmarkButton,
    queueButton,
  );

  player.appendChild(bar);

  yptControls = bar;
  yptCurrentPlayer = player;

  yptControls.classList.remove('ypt-controls-hidden');

  applySettingsToUI();

  updateSpeedDisplay();

  console.log('🎛️ Custom control bar created');

  return bar;
}

// SPEED DISPLAY

function updateSpeedDisplay() {
  if (!yptControls || !yptControls.isConnected) {
    return;
  }

  const video = document.querySelector('video');

  if (!video) {
    return;
  }

  const display = yptControls.querySelector('.ypt-speed-display');

  if (!display) {
    return;
  }

  const rate = Number(video.playbackRate);

  display.textContent = `${
    Number.isInteger(rate) ? rate : rate.toFixed(2).replace(/0+$/, '')
  }x`;
}

// BOOKMARK PANEL

function createBookmarkPanel() {
  if (yptBookmarkPanel && yptBookmarkPanel.isConnected) {
    return yptBookmarkPanel;
  }

  const panel = document.createElement('div');

  panel.className = 'ypt-bookmark-panel';

  panel.innerHTML = `
    <div class="ypt-bookmark-header">
      <div class="ypt-bookmark-title">
        🔖 Bookmarks
      </div>

      <button
        type="button"
        class="ypt-bookmark-close"
        aria-label="Close bookmarks"
      >
        ×
      </button>
    </div>

    <div class="ypt-bookmark-actions">
      <button
        type="button"
        class="ypt-add-bookmark-main"
      >
        🔖 Save Current Time
      </button>
    </div>

    <div class="ypt-bookmark-list"></div>
  `;

  panel.querySelector('.ypt-bookmark-close').addEventListener('click', () => {
    panel.style.display = 'none';
  });

  panel
    .querySelector('.ypt-add-bookmark-main')
    .addEventListener('click', async () => {
      await addCurrentBookmark();
    });

  document.body.appendChild(panel);

  yptBookmarkPanel = panel;

  return panel;
}

async function toggleBookmarkPanel() {
  if (getCurrentSettings().tools?.bookmarks === false) {
    return;
  }

  const panel = createBookmarkPanel();

  const isHidden = getComputedStyle(panel).display === 'none';

  panel.style.display = isHidden ? 'flex' : 'none';

  if (isHidden) {
    await renderBookmarks();
  }
}

async function addCurrentBookmark() {
  if (getCurrentSettings().tools?.bookmarks === false) {
    return;
  }

  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools.addBookmark !== 'function'
  ) {
    console.log('⚠️ Bookmark API unavailable');

    return;
  }

  const result = await window.youtubePowerTools.addBookmark();

  if (result) {
    await renderBookmarks();
  }
}

async function renderBookmarks() {
  if (!yptBookmarkPanel || !yptBookmarkPanel.isConnected) {
    return;
  }

  const list = yptBookmarkPanel.querySelector('.ypt-bookmark-list');

  if (!list) {
    return;
  }

  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools.getAllBookmarks !== 'function'
  ) {
    list.innerHTML =
      '<div class="ypt-bookmark-empty">Bookmark API unavailable.</div>';

    return;
  }

  const bookmarks = await window.youtubePowerTools.getAllBookmarks();

  if (!bookmarks.length) {
    list.innerHTML = `
      <div class="ypt-bookmark-empty">
        No bookmarks yet.
      </div>
    `;

    return;
  }

  list.innerHTML = '';

  bookmarks.forEach((bookmark) => {
    list.appendChild(createBookmarkItem(bookmark));
  });
}

function createBookmarkItem(bookmark) {
  const item = document.createElement('div');

  item.className = 'ypt-bookmark-item';

  item.innerHTML = `
    <div class="ypt-bookmark-item-info">
      <div class="ypt-bookmark-item-title">
        ${escapeHtml(bookmark.title)}
      </div>

      <div class="ypt-bookmark-item-time">
        ${formatLocalTime(bookmark.time)}
      </div>
    </div>

    <div class="ypt-bookmark-item-actions">
      <button
        type="button"
        class="ypt-bookmark-jump"
        title="Jump to bookmark"
      >
        ▶
      </button>

      <button
        type="button"
        class="ypt-bookmark-delete"
        title="Delete bookmark"
      >
        🗑
      </button>
    </div>
  `;

  item.querySelector('.ypt-bookmark-jump').addEventListener('click', () => {
    jumpToBookmark(bookmark);
  });

  item
    .querySelector('.ypt-bookmark-delete')
    .addEventListener('click', async () => {
      await deleteBookmark(bookmark.id);
    });

  return item;
}

function jumpToBookmark(bookmark) {
  const currentVideoId = window.youtubePowerTools?.getCurrentVideoId?.();

  if (currentVideoId === bookmark.videoId) {
    const video = document.querySelector('video');

    if (video) {
      video.currentTime = bookmark.time;

      video.play().catch(() => {});
    }

    return;
  }

  window.location.href = `https://www.youtube.com/watch?v=${bookmark.videoId}&t=${Math.floor(
    bookmark.time,
  )}s`;
}

async function deleteBookmark(bookmarkId) {
  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools.removeBookmark !== 'function'
  ) {
    return;
  }

  await window.youtubePowerTools.removeBookmark(bookmarkId);

  await renderBookmarks();
}

function escapeHtml(value) {
  const div = document.createElement('div');

  div.textContent = value || '';

  return div.innerHTML;
}

function formatLocalTime(seconds) {
  const totalSeconds = Math.max(0, Math.floor(Number(seconds) || 0));

  const minutes = Math.floor(totalSeconds / 60);

  const remainingSeconds = totalSeconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
}

// QUEUE PANEL

function createQueuePanel() {
  if (yptQueuePanel && yptQueuePanel.isConnected) {
    return yptQueuePanel;
  }

  const panel = document.createElement('div');

  panel.className = 'ypt-queue-panel';

  panel.innerHTML = `
    <div class="ypt-queue-header">
      <div class="ypt-queue-title">
        📋 Queue
      </div>

      <button
        type="button"
        class="ypt-queue-close"
        aria-label="Close queue"
      >
        ×
      </button>
    </div>

    <div class="ypt-queue-actions">
      <button
        type="button"
        class="ypt-add-queue-main"
      >
        ➕ Add Current Video
      </button>

      <button
        type="button"
        class="ypt-clear-queue"
      >
        Clear Queue
      </button>
    </div>

    <div class="ypt-queue-list"></div>
  `;

  panel.querySelector('.ypt-queue-close').addEventListener('click', () => {
    panel.style.display = 'none';
  });

  panel
    .querySelector('.ypt-add-queue-main')
    .addEventListener('click', async () => {
      await addCurrentQueueVideo();
    });

  panel
    .querySelector('.ypt-clear-queue')
    .addEventListener('click', async () => {
      await clearCurrentQueue();
    });

  document.body.appendChild(panel);

  yptQueuePanel = panel;

  return panel;
}

async function toggleQueuePanel() {
  if (getCurrentSettings().tools?.queue === false) {
    return;
  }

  const panel = createQueuePanel();

  const isHidden = getComputedStyle(panel).display === 'none';

  panel.style.display = isHidden ? 'flex' : 'none';

  if (isHidden) {
    await renderQueue();
  }
}

async function addCurrentQueueVideo() {
  if (getCurrentSettings().tools?.queue === false) {
    return;
  }

  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools.addToQueue !== 'function'
  ) {
    console.log('⚠️ Queue API unavailable');

    return;
  }

  await window.youtubePowerTools.addToQueue();

  await renderQueue();
}

async function clearCurrentQueue() {
  if (getCurrentSettings().tools?.queue === false) {
    return;
  }

  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools.clearQueue !== 'function'
  ) {
    return;
  }

  const confirmed = window.confirm('Clear all videos from your queue?');

  if (!confirmed) {
    return;
  }

  await window.youtubePowerTools.clearQueue();

  await renderQueue();
}

async function renderQueue() {
  if (!yptQueuePanel || !yptQueuePanel.isConnected) {
    return;
  }

  const list = yptQueuePanel.querySelector('.ypt-queue-list');

  if (!list) {
    return;
  }

  if (getCurrentSettings().tools?.queue === false) {
    yptQueuePanel.style.display = 'none';

    return;
  }

  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools.getQueue !== 'function'
  ) {
    list.innerHTML =
      '<div class="ypt-queue-empty">Queue API unavailable.</div>';

    return;
  }

  const queue = window.youtubePowerTools.getQueue();

  if (!queue.length) {
    list.innerHTML = `
      <div class="ypt-queue-empty">
        Your queue is empty.
      </div>
    `;

    return;
  }

  list.innerHTML = '';

  queue.forEach((item, index) => {
    list.appendChild(createQueueItem(item, index, queue.length));
  });
}

function createQueueItem(item, index, totalItems) {
  const queueItem = document.createElement('div');

  queueItem.className = 'ypt-queue-item';

  const safeTitle = escapeHtml(item.title || 'YouTube Video');

  queueItem.innerHTML = `
    <div class="ypt-queue-position">
      ${index + 1}
    </div>

    <div class="ypt-queue-item-info">
      <div class="ypt-queue-item-title">
        ${safeTitle}
      </div>

      <div class="ypt-queue-item-id">
        ${item.videoId}
      </div>
    </div>

    <div class="ypt-queue-item-actions">
      <button
        type="button"
        class="ypt-queue-up"
        title="Move up"
        ${index === 0 ? 'disabled' : ''}
      >
        ↑
      </button>

      <button
        type="button"
        class="ypt-queue-down"
        title="Move down"
        ${index === totalItems - 1 ? 'disabled' : ''}
      >
        ↓
      </button>

      <button
        type="button"
        class="ypt-queue-play"
        title="Play video"
      >
        ▶
      </button>

      <button
        type="button"
        class="ypt-queue-delete"
        title="Remove from queue"
      >
        🗑
      </button>
    </div>
  `;

  queueItem
    .querySelector('.ypt-queue-up')
    .addEventListener('click', async () => {
      await moveQueueItem(item.id, -1);
    });

  queueItem
    .querySelector('.ypt-queue-down')
    .addEventListener('click', async () => {
      await moveQueueItem(item.id, 1);
    });

  queueItem.querySelector('.ypt-queue-play').addEventListener('click', () => {
    playQueueItem(item.id);
  });

  queueItem
    .querySelector('.ypt-queue-delete')
    .addEventListener('click', async () => {
      await deleteQueueItem(item.id);
    });

  return queueItem;
}

async function moveQueueItem(queueId, direction) {
  if (getCurrentSettings().tools?.queue === false) {
    return;
  }

  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools.moveQueueItem !== 'function'
  ) {
    return;
  }

  await window.youtubePowerTools.moveQueueItem(queueId, direction);

  await renderQueue();
}

function playQueueItem(queueId) {
  if (getCurrentSettings().tools?.queue === false) {
    return;
  }

  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools.playQueueItem !== 'function'
  ) {
    return;
  }

  window.youtubePowerTools.playQueueItem(queueId);
}

async function deleteQueueItem(queueId) {
  if (getCurrentSettings().tools?.queue === false) {
    return;
  }

  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools.removeFromQueue !== 'function'
  ) {
    return;
  }

  await window.youtubePowerTools.removeFromQueue(queueId);

  await renderQueue();
}

// PLAYER DETECTION

function detectPlayer() {
  const player = findYouTubePlayer();

  if (!player) {
    return;
  }

  const settings = getCurrentSettings();

  // EXTENSION DISABLED

  if (settings.enabled === false) {
    if (yptControls && yptControls.isConnected) {
      yptControls.classList.add('ypt-controls-hidden');
    }

    if (yptBookmarkPanel) {
      yptBookmarkPanel.style.display = 'none';
    }

    if (yptQueuePanel) {
      yptQueuePanel.style.display = 'none';
    }

    return;
  }

  // NEW PLAYER

  if (player !== yptCurrentPlayer) {
    console.log('🎬 New YouTube player detected');

    yptControls = null;
    yptCurrentPlayer = player;

    if (settings.interface?.controlBar !== false) {
      createControlBar();
    }

    setTimeout(() => {
      applyDefaultSpeedToCurrentVideo();
    }, 150);

    return;
  }

  // CONTROL BAR MISSING

  if (
    settings.interface?.controlBar !== false &&
    (!yptControls || !yptControls.isConnected || !player.contains(yptControls))
  ) {
    console.log('🔄 Control bar missing — recreating...');

    yptControls = null;

    createControlBar();

    setTimeout(() => {
      applyDefaultSpeedToCurrentVideo();
    }, 100);

    return;
  }

  // APPLY SETTINGS

  applySettingsToUI();
}

// YOUTUBE PLAYER OBSERVER

function observeYouTubePlayer() {
  if (!document.body) {
    return;
  }

  const observer = new MutationObserver(() => {
    detectPlayer();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  console.log('👀 YouTube player observer started');
}

// START

async function startControls() {
  console.log('🎛️ Starting control system...');

  await loadYPTSettings();

  observeSettingsChanges();

  detectPlayer();

  // BACKUP PLAYER CHECK

  setInterval(() => {
    detectPlayer();
    updateSpeedDisplay();
  }, 500);

  // YOUTUBE SPA NAVIGATION

  document.addEventListener('yt-navigate-finish', () => {
    setTimeout(() => {
      detectPlayer();
      applyDefaultSpeedToCurrentVideo();
    }, 300);
  });

  // VIDEO ELEMENT DETECTION

  let lastVideo = null;

  setInterval(() => {
    const video = document.querySelector('video');

    if (video && video !== lastVideo) {
      lastVideo = video;

      console.log('🎥 New video element detected');

      setTimeout(() => {
        applyDefaultSpeed(video);
      }, 100);
    }
  }, 500);
}

// INITIALIZE

startControls();

observeYouTubePlayer();

console.log('🎛️ Custom control system started');
