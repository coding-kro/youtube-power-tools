console.log('🎛️ YouTube Power Tools controls loaded!');

let yptControls = null;
let yptCurrentPlayer = null;

// ===============================
// FIND YOUTUBE PLAYER
// ===============================

function findYouTubePlayer() {
  return document.querySelector('.html5-video-player');
}

// ===============================
// CREATE CONTROL BUTTON
// ===============================

function createButton(text, tooltip, className = '') {
  const button = document.createElement('button');

  button.type = 'button';

  button.className = `ypt-control-button ${className}`;

  button.textContent = text;

  button.dataset.tooltip = tooltip;

  return button;
}

// ===============================
// CREATE CONTROL BAR
// ===============================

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

  // =============================
  // SPEED DOWN
  // =============================

  const speedDown = createButton('−', 'Decrease speed');

  speedDown.addEventListener('click', () => {
    if (window.youtubePowerTools) {
      window.youtubePowerTools.decreaseSpeed();

      updateSpeedDisplay();
    }
  });

  // =============================
  // SPEED DISPLAY
  // =============================

  const speedDisplay = document.createElement('span');

  speedDisplay.className = 'ypt-speed-display';

  speedDisplay.textContent = '1x';

  speedDisplay.dataset.tooltip = 'Current playback speed';

  // =============================
  // SPEED UP
  // =============================

  const speedUp = createButton('+', 'Increase speed');

  speedUp.addEventListener('click', () => {
    if (window.youtubePowerTools) {
      window.youtubePowerTools.increaseSpeed();

      updateSpeedDisplay();
    }
  });

  // =============================
  // RESET SPEED
  // =============================

  const speedReset = createButton('1×', 'Reset speed');

  speedReset.addEventListener('click', () => {
    if (window.youtubePowerTools) {
      window.youtubePowerTools.resetSpeed();

      updateSpeedDisplay();
    }
  });

  // =============================
  // SEPARATOR
  // =============================

  const separator1 = document.createElement('span');

  separator1.className = 'ypt-separator';

  // =============================
  // LOOP A
  // =============================

  const loopA = createButton('A', 'Set loop start', 'ypt-loop-button');

  loopA.addEventListener('click', () => {
    if (window.youtubePowerTools) {
      window.youtubePowerTools.setLoopStart();

      loopA.classList.add('a-set');
    }
  });

  // =============================
  // LOOP B
  // =============================

  const loopB = createButton('B', 'Set loop end', 'ypt-loop-button');

  loopB.addEventListener('click', () => {
    if (window.youtubePowerTools) {
      window.youtubePowerTools.setLoopEnd();

      loopB.classList.add('b-set');
    }
  });

  // =============================
  // CLEAR LOOP
  // =============================

  const loopClear = createButton('×', 'Clear loop', 'ypt-loop-button');

  loopClear.addEventListener('click', () => {
    if (window.youtubePowerTools) {
      window.youtubePowerTools.clearLoop();

      loopA.classList.remove('a-set');

      loopB.classList.remove('b-set');
    }
  });

  // =============================
  // SEPARATOR
  // =============================

  const separator2 = document.createElement('span');

  separator2.className = 'ypt-separator';

  // =============================
  // PREVIOUS FRAME
  // =============================

  const previousFrame = createButton('‹', 'Previous frame');

  previousFrame.addEventListener('click', () => {
    if (window.youtubePowerTools) {
      window.youtubePowerTools.previousFrame();
    }
  });

  // =============================
  // NEXT FRAME
  // =============================

  const nextFrame = createButton('›', 'Next frame');

  nextFrame.addEventListener('click', () => {
    if (window.youtubePowerTools) {
      window.youtubePowerTools.nextFrame();
    }
  });

  // =============================
  // SCREENSHOT & TIMESTAMP BUTTONS
  // =============================

  const screenshotButton = createButton(
    '📸',
    'Screenshot',
    'ypt-screenshot-button',
  );

  screenshotButton.addEventListener('click', () => {
    if (
      window.youtubePowerTools &&
      window.youtubePowerTools.captureScreenshot
    ) {
      window.youtubePowerTools.captureScreenshot();
    }
  });

  const timestampButton = createButton(
    '🔗',
    'Copy timestamp link',
    'ypt-timestamp-button',
  );

  timestampButton.addEventListener('click', async () => {
    if (window.youtubePowerTools && window.youtubePowerTools.copyTimestampUrl) {
      await window.youtubePowerTools.copyTimestampUrl();
    }
  });

  const separator3 = document.createElement('div');
  separator3.className = 'ypt-separator';

  // =============================
  // VIDEO TOOLS TOGGLE
  // =============================

  const videoToolsToggle = createButton(
    '🎨',
    'Video tools',
    'ypt-video-tools-toggle',
  );

  videoToolsToggle.addEventListener('click', () => {
    let panel = document.querySelector('.ypt-video-tools');

    // If panel doesn't exist yet,
    // create it immediately.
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

  // =============================
  // APPEND CONTROLS
  // =============================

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
  );

  player.appendChild(bar);

  yptControls = bar;
  yptCurrentPlayer = player;

  updateSpeedDisplay();

  console.log('🎛️ Custom control bar created');

  return bar;
}

// ===============================
// UPDATE SPEED DISPLAY
// ===============================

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

// ===============================
// DETECT PLAYER CHANGES
// ===============================

function detectPlayer() {
  const player = findYouTubePlayer();

  if (!player) {
    return;
  }

  if (player !== yptCurrentPlayer) {
    yptControls = null;
    yptCurrentPlayer = player;

    createControlBar();
  }
}

// ===============================
// START
// ===============================

function startControls() {
  createControlBar();

  // YouTube can replace player DOM
  // during SPA navigation
  setInterval(() => {
    detectPlayer();
  }, 1000);
}

startControls();

console.log('🎛️ Custom control system started');
