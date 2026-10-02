console.log('🎛️ YouTube Power Tools controls loaded!');

let yptControls = null;
let yptCurrentPlayer = null;
let yptBookmarkPanel = null;

// FIND YOUTUBE PLAYER

function findYouTubePlayer() {
  return document.querySelector('.html5-video-player');
}

// CREATE CONTROL BUTTON

function createButton(text, tooltip, className = '') {
  const button = document.createElement('button');

  button.type = 'button';
  button.className = `ypt-control-button ${className}`;
  button.textContent = text;
  button.dataset.tooltip = tooltip;

  return button;
}

// CREATE CONTROL BAR

function createControlBar() {
  if (yptControls) {
    return yptControls;
  }

  const player = findYouTubePlayer();

  if (!player) {
    return null;
  }

  // Prevent duplicate UI
  const existing = player.querySelector('.ypt-control-bar');

  if (existing) {
    yptControls = existing;
    return existing;
  }

  const bar = document.createElement('div');

  bar.className = 'ypt-control-bar';

  // SPEED DOWN

  const speedDown = createButton('−', 'Decrease speed');

  speedDown.addEventListener('click', () => {
    if (window.youtubePowerTools?.decreaseSpeed) {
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
    if (window.youtubePowerTools?.increaseSpeed) {
      window.youtubePowerTools.increaseSpeed();
      updateSpeedDisplay();
    }
  });

  // RESET SPEED

  const speedReset = createButton('1×', 'Reset speed');

  speedReset.addEventListener('click', () => {
    if (window.youtubePowerTools?.resetSpeed) {
      window.youtubePowerTools.resetSpeed();
      updateSpeedDisplay();
    }
  });

  // SEPARATOR

  const separator1 = document.createElement('span');

  separator1.className = 'ypt-separator';

  // LOOP A

  const loopA = createButton('A', 'Set loop start', 'ypt-loop-button');

  loopA.addEventListener('click', () => {
    if (window.youtubePowerTools?.setLoopStart) {
      window.youtubePowerTools.setLoopStart();
      loopA.classList.add('a-set');
    }
  });

  // LOOP B

  const loopB = createButton('B', 'Set loop end', 'ypt-loop-button');

  loopB.addEventListener('click', () => {
    if (window.youtubePowerTools?.setLoopEnd) {
      window.youtubePowerTools.setLoopEnd();
      loopB.classList.add('b-set');
    }
  });

  // CLEAR LOOP

  const loopClear = createButton('×', 'Clear loop', 'ypt-loop-button');

  loopClear.addEventListener('click', () => {
    if (window.youtubePowerTools?.clearLoop) {
      window.youtubePowerTools.clearLoop();

      loopA.classList.remove('a-set');
      loopB.classList.remove('b-set');
    }
  });

  // SEPARATOR

  const separator2 = document.createElement('span');

  separator2.className = 'ypt-separator';

  // PREVIOUS FRAME

  const previousFrame = createButton('‹', 'Previous frame');

  previousFrame.addEventListener('click', () => {
    if (window.youtubePowerTools?.previousFrame) {
      window.youtubePowerTools.previousFrame();
    }
  });

  // NEXT FRAME

  const nextFrame = createButton('›', 'Next frame');

  nextFrame.addEventListener('click', () => {
    if (window.youtubePowerTools?.nextFrame) {
      window.youtubePowerTools.nextFrame();
    }
  });

  // SEPARATOR

  const separator3 = document.createElement('span');

  separator3.className = 'ypt-separator';

  // SCREENSHOT

  const screenshotButton = createButton(
    '📸',
    'Screenshot',
    'ypt-screenshot-button',
  );

  screenshotButton.addEventListener('click', () => {
    if (window.youtubePowerTools?.captureScreenshot) {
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
    if (window.youtubePowerTools?.copyTimestampUrl) {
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

  // BOOKMARK BUTTON

  const bookmarkButton = createButton('🔖', 'Bookmarks', 'ypt-bookmark-button');

  bookmarkButton.addEventListener('click', async () => {
    await toggleBookmarkPanel();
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
  );

  player.appendChild(bar);

  yptControls = bar;
  yptCurrentPlayer = player;

  updateSpeedDisplay();

  console.log('🎛️ Custom control bar created');

  return bar;
}

// UPDATE SPEED DISPLAY

function updateSpeedDisplay() {
  if (!yptControls) {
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

// BOOKMARK PANEL

function createBookmarkPanel() {
  if (yptBookmarkPanel) {
    return yptBookmarkPanel;
  }

  const player = findYouTubePlayer();

  if (!player) {
    return null;
  }

  const existing = player.querySelector('.ypt-bookmark-panel');

  if (existing) {
    yptBookmarkPanel = existing;
    return existing;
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
        title="Close bookmarks"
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

    <div class="ypt-bookmark-list">
      <div class="ypt-bookmark-empty">
        No bookmarks yet.
      </div>
    </div>
  `;

  player.appendChild(panel);

  yptBookmarkPanel = panel;

  const closeButton = panel.querySelector('.ypt-bookmark-close');

  closeButton.addEventListener('click', () => {
    panel.style.display = 'none';
  });

  const addButton = panel.querySelector('.ypt-add-bookmark-main');

  addButton.addEventListener('click', async () => {
    await addCurrentBookmark();
  });

  return panel;
}

// TOGGLE BOOKMARK PANEL

async function toggleBookmarkPanel() {
  const panel = createBookmarkPanel();

  if (!panel) {
    console.log('⚠️ Unable to create bookmark panel');
    return;
  }

  const isHidden = getComputedStyle(panel).display === 'none';

  if (isHidden) {
    panel.style.display = 'flex';

    await renderBookmarks();

    console.log('🔖 Bookmarks opened');
  } else {
    panel.style.display = 'none';

    console.log('🔖 Bookmarks closed');
  }
}

// ADD CURRENT BOOKMARK

async function addCurrentBookmark() {
  if (!window.youtubePowerTools?.addBookmark) {
    console.warn('[YPT Bookmarks] Bookmark API not available yet.');

    return;
  }

  const video = document.querySelector('video');

  if (!video) {
    console.warn('[YPT Bookmarks] No video detected.');

    return;
  }

  const videoId = window.youtubePowerTools.getCurrentVideoId?.();

  if (!videoId) {
    console.warn('[YPT Bookmarks] No video ID detected.');

    return;
  }

  const currentTime = video.currentTime || 0;

  // Prevent duplicate bookmark at almost same timestamp
  const existingBookmarks =
    (await window.youtubePowerTools.getCurrentVideoBookmarks?.()) || [];

  const duplicate = existingBookmarks.some(
    (bookmark) => Math.abs(bookmark.time - currentTime) <= 2,
  );

  if (duplicate) {
    console.log('🔖 Bookmark already exists near this timestamp.');

    await renderBookmarks();

    return;
  }

  const bookmark = await window.youtubePowerTools.addBookmark({
    time: currentTime,
  });

  if (bookmark) {
    console.log('🔖 Bookmark created:', bookmark);

    await renderBookmarks();
  }
}

// RENDER BOOKMARKS

async function renderBookmarks() {
  if (!yptBookmarkPanel) {
    return;
  }

  const list = yptBookmarkPanel.querySelector('.ypt-bookmark-list');

  if (!list) {
    return;
  }

  if (!window.youtubePowerTools?.getAllBookmarks) {
    list.innerHTML = `
      <div class="ypt-bookmark-empty">
        Bookmark system loading...
      </div>
    `;

    return;
  }

  const bookmarks = await window.youtubePowerTools.getAllBookmarks();

  if (!bookmarks.length) {
    list.innerHTML = `
      <div class="ypt-bookmark-empty">
        <div class="ypt-bookmark-empty-icon">
          🔖
        </div>

        <div>
          No bookmarks yet
        </div>

        <small>
          Save a timestamp while watching a video.
        </small>
      </div>
    `;

    return;
  }

  list.innerHTML = '';

  bookmarks.forEach((bookmark) => {
    const item = createBookmarkItem(bookmark);

    list.appendChild(item);
  });
}

// CREATE BOOKMARK ITEM

function createBookmarkItem(bookmark) {
  const item = document.createElement('div');

  item.className = 'ypt-bookmark-item';

  const title = bookmark.title || 'YouTube Video';

  const time = window.youtubePowerTools?.formatBookmarkTime
    ? window.youtubePowerTools.formatBookmarkTime(bookmark.time)
    : formatLocalTime(bookmark.time);

  item.innerHTML = `
    <div class="ypt-bookmark-item-info">

      <div
        class="ypt-bookmark-item-title"
        title="${escapeHtml(title)}"
      >
        ${escapeHtml(title)}
      </div>

      <div class="ypt-bookmark-item-time">
        ⏱ ${time}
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

  const jumpButton = item.querySelector('.ypt-bookmark-jump');

  const deleteButton = item.querySelector('.ypt-bookmark-delete');

  jumpButton.addEventListener('click', () => {
    jumpToBookmark(bookmark);
  });

  deleteButton.addEventListener('click', async () => {
    await deleteBookmark(bookmark.id);
  });

  return item;
}

// JUMP TO BOOKMARK

function jumpToBookmark(bookmark) {
  const currentVideoId = window.youtubePowerTools?.getCurrentVideoId?.();

  const video = document.querySelector('video');

  // Same video
  if (currentVideoId && currentVideoId === bookmark.videoId && video) {
    video.currentTime = bookmark.time;

    video.play().catch(() => {});

    console.log(`🔖 Jumped to ${formatLocalTime(bookmark.time)}`);

    return;
  }

  // Different video
  const targetUrl = `https://www.youtube.com/watch?v=${bookmark.videoId}&t=${Math.floor(
    bookmark.time,
  )}s`;

  window.location.href = targetUrl;
}

// DELETE BOOKMARK

async function deleteBookmark(bookmarkId) {
  if (!window.youtubePowerTools?.removeBookmark) {
    return;
  }

  await window.youtubePowerTools.removeBookmark(bookmarkId);

  console.log('🗑 Bookmark deleted:', bookmarkId);

  await renderBookmarks();
}

// ESCAPE HTML

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// LOCAL TIME FORMAT FALLBACK

function formatLocalTime(seconds) {
  if (!Number.isFinite(seconds)) {
    return '0:00';
  }

  seconds = Math.max(0, Math.floor(seconds));

  const hours = Math.floor(seconds / 3600);

  const minutes = Math.floor((seconds % 3600) / 60);

  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(
      2,
      '0',
    )}:${String(secs).padStart(2, '0')}`;
  }

  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

// DETECT PLAYER CHANGES

function detectPlayer() {
  const player = findYouTubePlayer();

  if (!player) {
    return;
  }

  if (player !== yptCurrentPlayer) {
    yptControls = null;
    yptBookmarkPanel = null;

    yptCurrentPlayer = player;

    createControlBar();
  }
}

// START

function startControls() {
  createControlBar();

  // YouTube can replace player DOM
  // during SPA navigation

  setInterval(() => {
    detectPlayer();

    updateSpeedDisplay();

    if (
      yptBookmarkPanel &&
      getComputedStyle(yptBookmarkPanel).display !== 'none'
    ) {
      renderBookmarks();
    }
  }, 1000);
}

startControls();

console.log('🎛️ Custom control system started');
