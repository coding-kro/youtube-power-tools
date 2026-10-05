(() => {
  'use strict';

  window.youtubePowerToolsLogger?.log('🎨 Video tools UI loaded!');

  let videoToolsPanel = null;
  let videoToolsPlayer = null;
  let videoToolsInitialized = false;

  // =================================
  // FIND YOUTUBE PLAYER
  // =================================

  function findVideoToolsPlayer() {
    return document.querySelector('.html5-video-player');
  }

  // =================================
  // CREATE SLIDER
  // =================================

  function createSlider({
    label,
    min,
    max,
    step,
    value,
    formatValue,
    onChange,
  }) {
    const row = document.createElement('div');

    row.className = 'ypt-video-tool-row';

    const labelElement = document.createElement('span');

    labelElement.className = 'ypt-video-tool-label';

    labelElement.textContent = label;

    const slider = document.createElement('input');

    slider.type = 'range';
    slider.className = 'ypt-video-tool-slider';

    slider.min = String(min);
    slider.max = String(max);
    slider.step = String(step);
    slider.value = String(value);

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
    const player = findVideoToolsPlayer();

    if (!player) {
      return null;
    }

    if (
      videoToolsPanel &&
      videoToolsPlayer === player &&
      videoToolsPanel.isConnected
    ) {
      return videoToolsPanel;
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
        window.youtubePowerTools?.setZoom?.(value);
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
        window.youtubePowerTools?.setBrightness?.(value / 100);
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
        window.youtubePowerTools?.setContrast?.(value / 100);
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
        window.youtubePowerTools?.setSaturation?.(value / 100);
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
        window.youtubePowerTools?.setGrayscale?.(value / 100);
      },
    });

    // =================================
    // RESET
    // =================================

    const resetButton = document.createElement('button');

    resetButton.type = 'button';
    resetButton.className = 'ypt-video-tools-reset';

    resetButton.textContent = '↺ Reset';

    resetButton.addEventListener('click', () => {
      window.youtubePowerTools?.resetVideoEffects?.();

      zoom.slider.value = '1';
      zoom.valueElement.textContent = '1.0x';

      brightness.slider.value = '100';
      brightness.valueElement.textContent = '100%';

      contrast.slider.value = '100';
      contrast.valueElement.textContent = '100%';

      saturation.slider.value = '100';
      saturation.valueElement.textContent = '100%';

      grayscale.slider.value = '0';
      grayscale.valueElement.textContent = '0%';
    });

    // =================================
    // APPEND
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
  // SHOW
  // =================================

  function showVideoTools() {
    const panel = createVideoToolsPanel();

    if (!panel) {
      window.youtubePowerToolsLogger?.warn(
        '⚠️ Unable to show Video Tools: player not found',
      );

      return false;
    }

    panel.style.display = 'flex';
    panel.setAttribute('data-visible', 'true');

    return true;
  }

  // =================================
  // HIDE
  // =================================

  function hideVideoTools() {
    if (!videoToolsPanel) {
      return false;
    }

    videoToolsPanel.style.display = 'none';
    videoToolsPanel.setAttribute('data-visible', 'false');

    return true;
  }

  // =================================
  // TOGGLE
  // =================================

  function toggleVideoTools() {
    const panel = createVideoToolsPanel();

    if (!panel) {
      return false;
    }

    const isVisible =
      panel.style.display === 'flex' ||
      panel.getAttribute('data-visible') === 'true';

    if (isVisible) {
      hideVideoTools();
    } else {
      showVideoTools();
    }

    return !isVisible;
  }

  // =================================
  // GET VISIBILITY
  // =================================

  function isVideoToolsVisible() {
    if (!videoToolsPanel) {
      return false;
    }

    return (
      videoToolsPanel.style.display === 'flex' ||
      videoToolsPanel.getAttribute('data-visible') === 'true'
    );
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
  // GLOBAL API
  // =================================

  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools !== 'object'
  ) {
    window.youtubePowerTools = {};
  }

  Object.assign(window.youtubePowerTools, {
    createVideoToolsPanel,
    showVideoTools,
    hideVideoTools,
    toggleVideoTools,
    isVideoToolsVisible,
  });

  // =================================
  // START
  // =================================

  function startVideoToolsUI() {
    if (videoToolsInitialized) {
      return;
    }

    videoToolsInitialized = true;

    createVideoToolsPanel();

    setInterval(() => {
      detectVideoToolsPlayer();
    }, 1000);

    window.youtubePowerToolsLogger?.log('🎨 Video tools UI started!');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startVideoToolsUI, {
      once: true,
    });
  } else {
    startVideoToolsUI();
  }
})();
