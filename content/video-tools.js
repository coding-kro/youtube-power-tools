window.youtubePowerToolsLogger?.log(
  '🎨 YouTube Power Tools video tools loaded!',
);

// =================================
// VIDEO TOOL CONFIG
// =================================

const VIDEO_TOOL_CONFIG = {
  minZoom: 1,
  maxZoom: 2,
  zoomStep: 0.1,

  minBrightness: 0.5,
  maxBrightness: 2,
  brightnessStep: 0.1,

  minContrast: 0.5,
  maxContrast: 2,
  contrastStep: 0.1,

  minSaturation: 0,
  maxSaturation: 2,
  saturationStep: 0.1,

  minGrayscale: 0,
  maxGrayscale: 1,
  grayscaleStep: 0.1,
};

// =================================
// CURRENT VIDEO SETTINGS
// =================================

let videoToolState = {
  zoom: 1,
  brightness: 1,
  contrast: 1,
  saturation: 1,
  grayscale: 0,
};

// =================================
// GET CURRENT VIDEO
// =================================

function getVideoElement() {
  return document.querySelector('video');
}

// =================================
// APPLY VIDEO EFFECTS
// =================================

function applyVideoEffects() {
  const video = getVideoElement();

  if (!video) {
    window.youtubePowerToolsLogger?.warn(
      '❌ No video found',
    );
    return;
  }

  video.style.filter = `
    brightness(${videoToolState.brightness})
    contrast(${videoToolState.contrast})
    saturate(${videoToolState.saturation})
    grayscale(${videoToolState.grayscale})
  `;

  video.style.transform = `
    scale(${videoToolState.zoom})
  `;

  video.style.transformOrigin = 'center center';

  window.youtubePowerToolsLogger?.log(
    '🎨 Video effects applied',
    {
      ...videoToolState,
    },
  );
}

// =================================
// CLAMP VALUE
// =================================

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// =================================
// SET ZOOM
// =================================

function setZoom(value) {
  videoToolState.zoom = clamp(
    Number(value),
    VIDEO_TOOL_CONFIG.minZoom,
    VIDEO_TOOL_CONFIG.maxZoom,
  );

  applyVideoEffects();

  window.youtubePowerToolsLogger?.log(
    `🔍 Zoom: ${videoToolState.zoom.toFixed(1)}x`,
  );
}

// =================================
// INCREASE ZOOM
// =================================

function increaseZoom() {
  setZoom(
    videoToolState.zoom +
      VIDEO_TOOL_CONFIG.zoomStep,
  );
}

// =================================
// DECREASE ZOOM
// =================================

function decreaseZoom() {
  setZoom(
    videoToolState.zoom -
      VIDEO_TOOL_CONFIG.zoomStep,
  );
}

// =================================
// SET BRIGHTNESS
// =================================

function setBrightness(value) {
  videoToolState.brightness = clamp(
    Number(value),
    VIDEO_TOOL_CONFIG.minBrightness,
    VIDEO_TOOL_CONFIG.maxBrightness,
  );

  applyVideoEffects();

  window.youtubePowerToolsLogger?.log(
    `☀️ Brightness: ${Math.round(
      videoToolState.brightness * 100,
    )}%`,
  );
}

// =================================
// SET CONTRAST
// =================================

function setContrast(value) {
  videoToolState.contrast = clamp(
    Number(value),
    VIDEO_TOOL_CONFIG.minContrast,
    VIDEO_TOOL_CONFIG.maxContrast,
  );

  applyVideoEffects();

  window.youtubePowerToolsLogger?.log(
    `🌓 Contrast: ${Math.round(
      videoToolState.contrast * 100,
    )}%`,
  );
}

// =================================
// SET SATURATION
// =================================

function setSaturation(value) {
  videoToolState.saturation = clamp(
    Number(value),
    VIDEO_TOOL_CONFIG.minSaturation,
    VIDEO_TOOL_CONFIG.maxSaturation,
  );

  applyVideoEffects();

  window.youtubePowerToolsLogger?.log(
    `🌈 Saturation: ${Math.round(
      videoToolState.saturation * 100,
    )}%`,
  );
}

// =================================
// SET GRAYSCALE
// =================================

function setGrayscale(value) {
  videoToolState.grayscale = clamp(
    Number(value),
    VIDEO_TOOL_CONFIG.minGrayscale,
    VIDEO_TOOL_CONFIG.maxGrayscale,
  );

  applyVideoEffects();

  window.youtubePowerToolsLogger?.log(
    `⚫ Grayscale: ${Math.round(
      videoToolState.grayscale * 100,
    )}%`,
  );
}

// =================================
// RESET VIDEO EFFECTS
// =================================

function resetVideoEffects() {
  videoToolState = {
    zoom: 1,
    brightness: 1,
    contrast: 1,
    saturation: 1,
    grayscale: 0,
  };

  applyVideoEffects();

  window.youtubePowerToolsLogger?.log(
    '🔄 Video effects reset',
  );
}

// =================================
// EXPOSE VIDEO TOOLS API
// =================================

window.youtubePowerTools = {
  ...(window.youtubePowerTools || {}),

  setZoom,
  increaseZoom,
  decreaseZoom,
  setBrightness,
  setContrast,
  setSaturation,
  setGrayscale,
  resetVideoEffects,
};

window.youtubePowerToolsLogger?.log(
  '🎨 Video tools engine ready!',
);