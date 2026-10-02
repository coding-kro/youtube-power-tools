console.log('🎛️ YouTube Power Tools controls loaded!');

let yptControls = null;
let yptCurrentPlayer = null;
let yptBookmarkPanel = null;
let yptQueuePanel = null;

//  PLAYER

function findYouTubePlayer() {
  return document.querySelector('.html5-video-player');
}

//  BUTTON

function createButton(text, tooltip, className = '') {
  const button = document.createElement('button');

  button.type = 'button';
  button.className = `ypt-control-button ${className}`;
  button.textContent = text;
  button.dataset.tooltip = tooltip;

  return button;
}

//  CONTROL BAR

function createControlBar() {
  const player = findYouTubePlayer();

  if (!player) {
    return null;
  }

  /*
   * Reuse our current control bar only when
   * it is still actually connected to the player.
   */
  if (yptControls && yptControls.isConnected && player.contains(yptControls)) {
    return yptControls;
  }

  yptControls = null;

  /*
   * YouTube may have recreated the player but
   * our old bar may already exist inside it.
   */
  const existing = player.querySelector('.ypt-control-bar');

  if (existing) {
    yptControls = existing;
    yptCurrentPlayer = player;

    updateSpeedDisplay();

    return existing;
  }

  const bar = document.createElement('div');

  bar.className = 'ypt-control-bar';

  //  SPEED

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
      updateSpeedDisplay();
    }
  });

  //  LOOP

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

  //  FRAME CONTROLS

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

  //  SCREENSHOT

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

  //  TIMESTAMP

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

  //  VIDEO TOOLS

  const videoToolsToggle = createButton(
    '🎨',
    'Video tools',
    'ypt-video-tools-toggle',
  );

  videoToolsToggle.addEventListener('click', () => {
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

  //  BOOKMARK

  const bookmarkButton = createButton('🔖', 'Bookmarks', 'ypt-bookmark-button');

  bookmarkButton.addEventListener('click', () => {
    toggleBookmarkPanel();
  });

  //  QUEUE

  const queueButton = createButton('📋', 'Queue', 'ypt-queue-button');

  queueButton.addEventListener('click', () => {
    toggleQueuePanel();
  });

  //  APPEND CONTROLS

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

  updateSpeedDisplay();

  console.log('🎛️ Custom control bar created');

  return bar;
}

//  SPEED DISPLAY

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

  display.textContent = `${video.playbackRate}x`;
}

//  BOOKMARK PANEL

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
  const panel = createBookmarkPanel();

  const isHidden = getComputedStyle(panel).display === 'none';

  panel.style.display = isHidden ? 'flex' : 'none';

  if (isHidden) {
    await renderBookmarks();
  }
}

async function addCurrentBookmark() {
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

//  QUEUE PANEL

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
  const panel = createQueuePanel();

  const isHidden = getComputedStyle(panel).display === 'none';

  panel.style.display = isHidden ? 'flex' : 'none';

  if (isHidden) {
    await renderQueue();
  }
}

async function addCurrentQueueVideo() {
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
  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools.playQueueItem !== 'function'
  ) {
    return;
  }

  window.youtubePowerTools.playQueueItem(queueId);
}

async function deleteQueueItem(queueId) {
  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools.removeFromQueue !== 'function'
  ) {
    return;
  }

  await window.youtubePowerTools.removeFromQueue(queueId);

  await renderQueue();
}

//  PLAYER DETECTION

function detectPlayer() {
  const player = findYouTubePlayer();

  if (!player) {
    return;
  }

  /*
   * YouTube created a completely new player.
   */
  if (player !== yptCurrentPlayer) {
    console.log('🎬 New YouTube player detected');

    yptControls = null;
    yptCurrentPlayer = player;

    createControlBar();

    return;
  }

  /*
   * YouTube removed our control bar.
   */
  if (
    !yptControls ||
    !yptControls.isConnected ||
    !player.contains(yptControls)
  ) {
    console.log('🔄 Control bar missing — recreating...');

    yptControls = null;

    createControlBar();
  }
}

//  YOUTUBE PLAYER OBSERVER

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

//  START

function startControls() {
  console.log('🎛️ Starting control system...');

  detectPlayer();

  /*
   * Backup check.
   * MutationObserver handles DOM changes,
   * while this interval protects against
   * YouTube changes that aren't caught as
   * expected.
   */
  setInterval(() => {
    detectPlayer();
    updateSpeedDisplay();
  }, 500);
}

startControls();
observeYouTubePlayer();

console.log('🎛️ Custom control system started');
