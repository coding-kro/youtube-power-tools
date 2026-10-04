window.youtubePowerToolsLogger?.log('🎛️ YouTube Power Tools controls loaded!');

let yptControls = null;
let yptCurrentPlayer = null;
let yptBookmarkPanel = null;
let yptQueuePanel = null;
let yptSettings = null;

let yptQueueActionBusy = false;

// PERFORMANCE
let yptPlayerObserver = null;
let yptControlMonitor = null;
let yptMonitorFrame = null;
let yptCurrentVideo = null;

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
    window.youtubePowerToolsLogger?.error(
      '❌ Failed to load YPT settings:',
      error,
    );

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
  const rawSpeed = getCurrentSettings()?.playback?.defaultSpeed;

  const speed = Number(rawSpeed);

  if (!Number.isFinite(speed)) {
    window.youtubePowerToolsLogger?.warn(
      '⚠️ Invalid configured default speed:',
      rawSpeed,
      '→ using 1x',
    );

    return 1;
  }

  return Math.min(10, Math.max(0.25, speed));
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

  // When Remember Speed is ON, the saved speed manager
  // remains responsible for restoring the remembered speed.
  if (settings.playback?.rememberSpeed !== false) {
    return;
  }

  const speed = getConfiguredDefaultSpeed();

  try {
    targetVideo.playbackRate = speed;

    window.youtubePowerToolsLogger?.log(`⚡ Default speed applied: ${speed}x`);

    updateSpeedDisplay();
  } catch (error) {
    window.youtubePowerToolsLogger?.warn(
      '⚠️ Unable to apply default speed:',
      error,
    );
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

  // EXTENSION AND CONTROL BAR VISIBILITY

  if (yptControls && yptControls.isConnected) {
    const shouldHideControlBar =
      settings.enabled === false || settings.interface?.controlBar === false;

    yptControls.classList.toggle('ypt-controls-hidden', shouldHideControlBar);

    // Update layout and tools immediately.
    applyCompactControls();
    applyTooltipSetting();
    applyToolVisibility();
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

  // QUEUE

  if (settings.tools?.queue === false && yptQueuePanel) {
    yptQueuePanel.style.display = 'none';
  }

  // BOOKMARKS

  if (settings.tools?.bookmarks === false && yptBookmarkPanel) {
    yptBookmarkPanel.style.display = 'none';
  }

  // VIDEO TOOLS

  if (settings.tools?.videoTools === false) {
    const videoToolsPanel = document.querySelector('.ypt-video-tools');

    if (videoToolsPanel) {
      videoToolsPanel.style.display = 'none';
    }
  }

  // DEFAULT SPEED
  // Only apply the configured default when Remember Speed is OFF.

  if (settings.playback?.rememberSpeed === false) {
    applyDefaultSpeedToCurrentVideo();
  }
}

function applyCompactControls() {
  if (!yptControls || !yptControls.isConnected) {
    return;
  }

  const compact = getCurrentSettings().interface?.compactControls === true;

  yptControls.classList.toggle('ypt-compact-controls', compact);
}

function applyTooltipSetting() {
  if (!yptControls || !yptControls.isConnected) {
    return;
  }

  const enabled = getCurrentSettings().interface?.tooltips !== false;

  yptControls.classList.toggle('ypt-tooltips-disabled', !enabled);
}

function applyToolVisibility() {
  if (!yptControls || !yptControls.isConnected) {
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
  if (
    !chrome.storage ||
    !chrome.storage.onChanged ||
    observeSettingsChanges.initialized
  ) {
    return;
  }

  observeSettingsChanges.initialized = true;

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes.youtubePowerToolsSettings) {
      return;
    }

    const newSettings = changes.youtubePowerToolsSettings.newValue;

    yptSettings = mergeSettings(YPT_DEFAULT_SETTINGS, newSettings);

    window.youtubePowerToolsLogger?.log(
      '⚙️ Settings updated from popup:',
      yptSettings,
    );

    // Apply visibility, compact layout, and tool settings.
    applySettingsToUI();

    // If the control bar was switched back ON,
    // ensure it exists on the current player.
    if (
      yptSettings.enabled !== false &&
      yptSettings.interface?.controlBar !== false
    ) {
      detectPlayer();
    }
  });

  window.youtubePowerToolsLogger?.log('👂 Settings change listener started');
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
  button.title = tooltip;

  return button;
}

// CONTROL BAR

function createControlBar() {
  const player = findYouTubePlayer();

  if (!player) {
    return null;
  }

  const settings = getCurrentSettings();

  if (settings.enabled === false || settings.interface?.controlBar === false) {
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

  // SPEED DOWN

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

  // SPEED DISPLAY

  const speedDisplay = document.createElement('span');

  speedDisplay.className = 'ypt-speed-display';

  speedDisplay.textContent = '1x';

  speedDisplay.dataset.tooltip = 'Current playback speed';

  // SPEED UP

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

  // RESET SPEED

  const speedReset = createButton('1×', 'Reset to default speed');

  speedReset.addEventListener('click', async () => {
    try {
      if (
        window.youtubePowerTools &&
        typeof window.youtubePowerTools.resetSpeed === 'function'
      ) {
        await window.youtubePowerTools.resetSpeed();

        updateSpeedDisplay();

        window.youtubePowerToolsLogger?.log(
          '✅ Speed reset to configured default',
        );

        return;
      }

      window.youtubePowerToolsLogger?.warn('⚠️ resetSpeed API unavailable');
    } catch (error) {
      window.youtubePowerToolsLogger?.error('❌ Failed to reset speed:', error);
    }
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

    if (!panel && typeof createVideoToolsPanel === 'function') {
      panel = createVideoToolsPanel();
    }

    if (!panel) {
      window.youtubePowerToolsLogger?.warn(
        '⚠️ Unable to create video tools panel',
      );

      return;
    }

    const isHidden = getComputedStyle(panel).display === 'none';

    panel.style.display = isHidden ? 'flex' : 'none';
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

  window.youtubePowerToolsLogger?.log('🎛️ Custom control bar created');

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
    Number.isInteger(rate)
      ? rate
      : rate.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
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
    window.youtubePowerToolsLogger?.warn('⚠️ Bookmark API unavailable');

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

  window.location.href = `https://www.youtube.com/watch?v=${encodeURIComponent(
    bookmark.videoId,
  )}&t=${Math.floor(bookmark.time)}s`;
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

function setupQueueUpdates() {
  window.addEventListener('ypt-queue-updated', (event) => {
    if (!yptQueuePanel || !yptQueuePanel.isConnected) {
      return;
    }

    if (getCurrentSettings().tools?.queue === false) {
      return;
    }

    const updatedQueue = event.detail?.queue;

    if (!Array.isArray(updatedQueue)) {
      window.youtubePowerToolsLogger?.warn(
        '⚠️ Invalid queue update event:',
        event.detail,
      );

      return;
    }

    window.youtubePowerToolsLogger?.log(
      '🔄 Queue UI update received:',
      updatedQueue.map((item) => item.title),
    );

    renderQueue(updatedQueue);
  });

  window.youtubePowerToolsLogger?.log('📋 Queue UI listener ready');
}

async function toggleQueuePanel() {
  if (getCurrentSettings().tools?.queue === false) {
    return;
  }

  const panel = createQueuePanel();

  const isHidden = getComputedStyle(panel).display === 'none';

  panel.style.display = isHidden ? 'flex' : 'none';

  if (isHidden) {
    renderQueue();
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
    window.youtubePowerToolsLogger?.warn('⚠️ Queue API unavailable');

    return;
  }

  try {
    const added = await window.youtubePowerTools.addToQueue();

    if (added) {
      renderQueue();
    }
  } catch (error) {
    window.youtubePowerToolsLogger?.error(
      '❌ Failed to add video to queue:',
      error,
    );
  }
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

  try {
    await window.youtubePowerTools.clearQueue();

    renderQueue();
  } catch (error) {
    window.youtubePowerToolsLogger?.error('❌ Failed to clear queue:', error);
  }
}

// RENDER QUEUE

function renderQueue(queueData = null) {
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

  let queue;

  if (Array.isArray(queueData)) {
    queue = queueData;
  } else {
    if (
      !window.youtubePowerTools ||
      typeof window.youtubePowerTools.getQueue !== 'function'
    ) {
      list.innerHTML = `
        <div class="ypt-queue-empty">
          Queue API unavailable.
        </div>
      `;

      return;
    }

    queue = window.youtubePowerTools.getQueue();
  }

  if (!Array.isArray(queue)) {
    window.youtubePowerToolsLogger?.warn('⚠️ Invalid queue data:', queue);

    return;
  }

  /*
   * Always clear the current DOM.
   */
  list.replaceChildren();

  if (queue.length === 0) {
    list.innerHTML = `
      <div class="ypt-queue-empty">
        Your queue is empty.
      </div>
    `;

    return;
  }

  const fragment = document.createDocumentFragment();

  queue.forEach((item, index) => {
    const queueItem = createQueueItem(item, index, queue.length);

    /*
     * Make sure CSS cannot change the visual order.
     */
    queueItem.style.order = 'initial';

    fragment.appendChild(queueItem);
  });

  list.appendChild(fragment);

  /*
   * Force layout.
   */
  void list.offsetHeight;

  window.youtubePowerToolsLogger?.log(
    '📋 Queue rendered:',
    queue.map((item) => item.title),
  );
}

// CREATE QUEUE ITEM

function createQueueItem(item, index, totalItems) {
  const queueItem = document.createElement('div');

  queueItem.className = 'ypt-queue-item';

  queueItem.dataset.queueId = item.id;

  queueItem.innerHTML = `
    <div class="ypt-queue-position">
      ${index + 1}
    </div>

    <div class="ypt-queue-item-info">
      <div class="ypt-queue-item-title">
        ${escapeHtml(item.title || 'YouTube Video')}
      </div>

      <div class="ypt-queue-item-id">
        ${escapeHtml(item.videoId || '')}
      </div>
    </div>

    <div class="ypt-queue-item-actions">
      <button
        type="button"
        class="ypt-queue-up"
        title="Move up"
      >
        ↑
      </button>

      <button
        type="button"
        class="ypt-queue-down"
        title="Move down"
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

  /*
   * MOVE UP
   */

  queueItem
    .querySelector('.ypt-queue-up')
    .addEventListener('click', async () => {
      await moveQueueItem(item.id, -1);
    });

  /*
   * MOVE DOWN
   */

  queueItem
    .querySelector('.ypt-queue-down')
    .addEventListener('click', async () => {
      await moveQueueItem(item.id, 1);
    });

  /*
   * PLAY
   */

  queueItem.querySelector('.ypt-queue-play').addEventListener('click', () => {
    playQueueItem(item.id);
  });

  /*
   * DELETE
   */

  queueItem
    .querySelector('.ypt-queue-delete')
    .addEventListener('click', async () => {
      await deleteQueueItem(item.id);
    });

  return queueItem;
}

// MOVE QUEUE ITEM

async function moveQueueItem(queueId, direction) {
  if (getCurrentSettings().tools?.queue === false) {
    return;
  }

  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools.moveQueueItem !== 'function'
  ) {
    window.youtubePowerToolsLogger?.warn('⚠️ Queue move API unavailable');

    return;
  }

  if (yptQueueActionBusy) {
    return;
  }

  yptQueueActionBusy = true;

  try {
    const updatedQueue = await window.youtubePowerTools.moveQueueItem(
      queueId,
      direction,
    );

    if (!Array.isArray(updatedQueue)) {
      window.youtubePowerToolsLogger?.warn(
        '⚠️ Invalid queue returned:',
        updatedQueue,
      );

      return;
    }

    window.youtubePowerToolsLogger?.log(
      '✅ Queue move completed:',
      updatedQueue.map((item) => item.title),
    );

    /*
     * Do NOT manually manipulate the DOM here.
     *
     * queue.js -> saveQueue() -> ypt-queue-updated
     * will cause renderQueue() automatically.
     */
  } catch (error) {
    window.youtubePowerToolsLogger?.error(
      '❌ Failed to move queue item:',
      error,
    );
  } finally {
    yptQueueActionBusy = false;
  }
}

// PLAY QUEUE ITEM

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

// DELETE QUEUE ITEM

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

  try {
    await window.youtubePowerTools.removeFromQueue(queueId);

    renderQueue();
  } catch (error) {
    window.youtubePowerToolsLogger?.error(
      '❌ Failed to delete queue item:',
      error,
    );
  }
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

  // CUSTOM CONTROL BAR OFF

  if (settings.interface?.controlBar === false) {
    if (yptControls && yptControls.isConnected) {
      yptControls.classList.add('ypt-controls-hidden');
    }

    return;
  }

  // NEW PLAYER

  if (player !== yptCurrentPlayer) {
    window.youtubePowerToolsLogger?.log('🎬 New YouTube player detected');

    yptControls = null;
    yptCurrentPlayer = player;
    yptCurrentVideo = null;

    createControlBar();

    setTimeout(() => {
      applyDefaultSpeedToCurrentVideo();
    }, 150);

    return;
  }

  // CONTROL BAR MISSING

  if (
    !yptControls ||
    !yptControls.isConnected ||
    !player.contains(yptControls)
  ) {
    window.youtubePowerToolsLogger?.log(
      '🔄 Control bar missing — recreating...',
    );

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
  if (!document.body || yptPlayerObserver) {
    return;
  }

  yptPlayerObserver = new MutationObserver(() => {
    if (yptMonitorFrame !== null) {
      return;
    }

    yptMonitorFrame = requestAnimationFrame(() => {
      yptMonitorFrame = null;
      detectPlayer();
    });
  });

  yptPlayerObserver.observe(document.body, {
    childList: true,
    subtree: true,
  });

  window.youtubePowerToolsLogger?.log('👀 YouTube player observer started');
}

// START

async function startControls() {
  window.youtubePowerToolsLogger?.log('🎛️ Starting control system...');

  await loadYPTSettings();

  observeSettingsChanges();

  detectPlayer();

  // One monitor handles player checks, video changes,
  // and the playback speed display.

  if (!yptControlMonitor) {
    yptControlMonitor = setInterval(() => {
      detectPlayer();

      const video = document.querySelector('video');

      if (video && video !== yptCurrentVideo) {
        yptCurrentVideo = video;

        window.youtubePowerToolsLogger?.log('🎥 New video element detected');

        setTimeout(() => {
          if (video.isConnected && document.querySelector('video') === video) {
            applyDefaultSpeed(video);
          }
        }, 100);
      }

      if (!video) {
        yptCurrentVideo = null;
      }

      updateSpeedDisplay();
    }, 500);
  }

  // YouTube SPA navigation

  document.addEventListener('yt-navigate-finish', () => {
    yptCurrentPlayer = null;
    yptCurrentVideo = null;

    setTimeout(() => {
      detectPlayer();
      applyDefaultSpeedToCurrentVideo();
    }, 300);
  });
}

// INITIALIZE

setupQueueUpdates();
startControls();

observeYouTubePlayer();

window.youtubePowerToolsLogger?.log('🎛️ Custom control system started');

updateSpeedDisplay();
