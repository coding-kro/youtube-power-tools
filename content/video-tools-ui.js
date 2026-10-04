window.youtubePowerToolsLogger?.log('🎨 Video tools UI loaded!');

let videoToolsPanel = null;
let videoToolsPlayer = null;

// =================================
// FIND YOUTUBE PLAYER
// =================================

function findVideoToolsPlayer() {
  return document.querySelector('.html5-video-player');
}

// =================================
// CREATE SLIDER
// =================================

function createSlider({ label, min, max, step, value, formatValue, onChange }) {
  const row = document.createElement('div');

  row.className = 'ypt-video-tool-row';

  const labelElement = document.createElement('span');

  labelElement.className = 'ypt-video-tool-label';
  labelElement.textContent = label;

  const slider = document.createElement('input');

  slider.type = 'range';
  slider.className = 'ypt-video-tool-slider';
  slider.min = min;
  slider.max = max;
  slider.step = step;
  slider.value = value;

  const valueElement = document.createElement('span');

  valueElement.className = 'ypt-video-tool-value';
  valueElement.textContent = formatValue(value);

  slider.addEventListener('input', () => {
    const currentValue = Number(slider.value);

    valueElement.textContent = formatValue(currentValue);

    onChange(currentValue);
  });

  row.append(labelElement, slider, valueElement);

  return {
    row,
    slider,
    valueElement,
  };
}

// =================================
// CREATE VIDEO TOOLS PANEL
// =================================

function createVideoToolsPanel() {
  if (videoToolsPanel) {
    return videoToolsPanel;
  }

  const player = findVideoToolsPlayer();

  if (!player) {
    return null;
  }

  const existing = player.querySelector('.ypt-video-tools');

  if (existing) {
    videoToolsPanel = existing;
    videoToolsPlayer = player;

    return existing;
  }

  const panel = document.createElement('div');

  panel.className = 'ypt-video-tools';

  // =================================
  // TITLE
  // =================================

  const title = document.createElement('div');

  title.className = 'ypt-video-tools-title';
  title.textContent = '🎨 Video Tools';

  panel.appendChild(title);

  // =================================
  // ZOOM
  // =================================

  const zoom = createSlider({
    label: 'Zoom',
    min: 1,
    max: 2,
    step: 0.1,
    value: 1,

    formatValue: (value) => `${value.toFixed(1)}x`,

    onChange: (value) => {
      if (window.youtubePowerTools) {
        window.youtubePowerTools.setZoom(value);
      }
    },
  });

  // =================================
  // BRIGHTNESS
  // =================================

  const brightness = createSlider({
    label: 'Brightness',
    min: 50,
    max: 200,
    step: 5,
    value: 100,

    formatValue: (value) => `${value}%`,

    onChange: (value) => {
      if (window.youtubePowerTools) {
        window.youtubePowerTools.setBrightness(value / 100);
      }
    },
  });

  // =================================
  // CONTRAST
  // =================================

  const contrast = createSlider({
    label: 'Contrast',
    min: 50,
    max: 200,
    step: 5,
    value: 100,

    formatValue: (value) => `${value}%`,

    onChange: (value) => {
      if (window.youtubePowerTools) {
        window.youtubePowerTools.setContrast(value / 100);
      }
    },
  });

  // =================================
  // SATURATION
  // =================================

  const saturation = createSlider({
    label: 'Saturation',
    min: 0,
    max: 200,
    step: 5,
    value: 100,

    formatValue: (value) => `${value}%`,

    onChange: (value) => {
      if (window.youtubePowerTools) {
        window.youtubePowerTools.setSaturation(value / 100);
      }
    },
  });

  // =================================
  // GRAYSCALE
  // =================================

  const grayscale = createSlider({
    label: 'Grayscale',
    min: 0,
    max: 100,
    step: 5,
    value: 0,

    formatValue: (value) => `${value}%`,

    onChange: (value) => {
      if (window.youtubePowerTools) {
        window.youtubePowerTools.setGrayscale(value / 100);
      }
    },
  });

  // =================================
  // RESET BUTTON
  // =================================

  const resetButton = document.createElement('button');

  resetButton.type = 'button';
  resetButton.className = 'ypt-video-tools-reset';
  resetButton.textContent = '↺ Reset';

  resetButton.addEventListener('click', () => {
    if (window.youtubePowerTools) {
      window.youtubePowerTools.resetVideoEffects();
    }

    zoom.slider.value = 1;
    zoom.valueElement.textContent = '1.0x';

    brightness.slider.value = 100;
    brightness.valueElement.textContent = '100%';

    contrast.slider.value = 100;
    contrast.valueElement.textContent = '100%';

    saturation.slider.value = 100;
    saturation.valueElement.textContent = '100%';

    grayscale.slider.value = 0;
    grayscale.valueElement.textContent = '0%';
  });

  // =================================
  // APPEND UI
  // =================================

  panel.append(
    zoom.row,
    brightness.row,
    contrast.row,
    saturation.row,
    grayscale.row,
    resetButton,
  );

  player.appendChild(panel);

  videoToolsPanel = panel;
  videoToolsPlayer = player;

  window.youtubePowerToolsLogger?.log('🎨 Video tools panel created');

  return panel;
}

// =================================
// DETECT PLAYER CHANGES
// =================================

function detectVideoToolsPlayer() {
  const player = findVideoToolsPlayer();

  if (!player) {
    return;
  }

  if (player !== videoToolsPlayer) {
    videoToolsPanel = null;
    videoToolsPlayer = player;

    createVideoToolsPanel();
  }
}

// =================================
// START
// =================================

function startVideoToolsUI() {
  createVideoToolsPanel();

  setInterval(() => {
    detectVideoToolsPlayer();
  }, 1000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startVideoToolsUI);
} else {
  startVideoToolsUI();
}

window.youtubePowerToolsLogger?.log('🎨 Video tools UI started!');
