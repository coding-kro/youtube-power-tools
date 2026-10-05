(() => {
  'use strict';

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
    return (
      document.querySelector('#movie_player video.html5-main-video') ||
      document.querySelector('video.html5-main-video') ||
      document.querySelector('video')
    );
  }

  // =================================
  // APPLY VIDEO EFFECTS
  // =================================

  function applyVideoEffects() {
    const video = getVideoElement();

    if (!video) {
      window.youtubePowerToolsLogger?.warn('❌ No video found');

      return false;
    }

    video.style.filter = [
      `brightness(${videoToolState.brightness})`,
      `contrast(${videoToolState.contrast})`,
      `saturate(${videoToolState.saturation})`,
      `grayscale(${videoToolState.grayscale})`,
    ].join(' ');

    video.style.transform = `scale(${videoToolState.zoom})`;
    video.style.transformOrigin = 'center center';

    window.youtubePowerToolsLogger?.log('🎨 Video effects applied', {
      ...videoToolState,
    });

    return true;
  }

  // =================================
  // CLAMP
  // =================================

  function clamp(value, min, max) {
    const numericValue = Number(value);

    if (!Number.isFinite(numericValue)) {
      return min;
    }

    return Math.min(Math.max(numericValue, min), max);
  }

  // =================================
  // SET ZOOM
  // =================================

  function setZoom(value) {
    videoToolState.zoom = clamp(
      value,
      VIDEO_TOOL_CONFIG.minZoom,
      VIDEO_TOOL_CONFIG.maxZoom,
    );

    applyVideoEffects();

    window.youtubePowerToolsLogger?.log(
      `🔍 Zoom: ${videoToolState.zoom.toFixed(1)}x`,
    );

    return videoToolState.zoom;
  }

  // =================================
  // INCREASE ZOOM
  // =================================

  function increaseZoom() {
    return setZoom(videoToolState.zoom + VIDEO_TOOL_CONFIG.zoomStep);
  }

  // =================================
  // DECREASE ZOOM
  // =================================

  function decreaseZoom() {
    return setZoom(videoToolState.zoom - VIDEO_TOOL_CONFIG.zoomStep);
  }

  // =================================
  // SET BRIGHTNESS
  // =================================

  function setBrightness(value) {
    videoToolState.brightness = clamp(
      value,
      VIDEO_TOOL_CONFIG.minBrightness,
      VIDEO_TOOL_CONFIG.maxBrightness,
    );

    applyVideoEffects();

    window.youtubePowerToolsLogger?.log(
      `☀️ Brightness: ${Math.round(videoToolState.brightness * 100)}%`,
    );

    return videoToolState.brightness;
  }

  // =================================
  // SET CONTRAST
  // =================================

  function setContrast(value) {
    videoToolState.contrast = clamp(
      value,
      VIDEO_TOOL_CONFIG.minContrast,
      VIDEO_TOOL_CONFIG.maxContrast,
    );

    applyVideoEffects();

    window.youtubePowerToolsLogger?.log(
      `🌓 Contrast: ${Math.round(videoToolState.contrast * 100)}%`,
    );

    return videoToolState.contrast;
  }

  // =================================
  // SET SATURATION
  // =================================

  function setSaturation(value) {
    videoToolState.saturation = clamp(
      value,
      VIDEO_TOOL_CONFIG.minSaturation,
      VIDEO_TOOL_CONFIG.maxSaturation,
    );

    applyVideoEffects();

    window.youtubePowerToolsLogger?.log(
      `🌈 Saturation: ${Math.round(videoToolState.saturation * 100)}%`,
    );

    return videoToolState.saturation;
  }

  // =================================
  // SET GRAYSCALE
  // =================================

  function setGrayscale(value) {
    videoToolState.grayscale = clamp(
      value,
      VIDEO_TOOL_CONFIG.minGrayscale,
      VIDEO_TOOL_CONFIG.maxGrayscale,
    );

    applyVideoEffects();

    window.youtubePowerToolsLogger?.log(
      `⚫ Grayscale: ${Math.round(videoToolState.grayscale * 100)}%`,
    );

    return videoToolState.grayscale;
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

    window.youtubePowerToolsLogger?.log('🔄 Video effects reset');

    return {
      ...videoToolState,
    };
  }

  // =================================
  // GET STATE
  // =================================

  function getVideoToolState() {
    return {
      ...videoToolState,
    };
  }

  // =================================
  // EXPOSE API
  // =================================

  if (
    !window.youtubePowerTools ||
    typeof window.youtubePowerTools !== 'object'
  ) {
    window.youtubePowerTools = {};
  }

  Object.assign(window.youtubePowerTools, {
    setZoom,
    increaseZoom,
    decreaseZoom,

    setBrightness,
    setContrast,
    setSaturation,
    setGrayscale,

    resetVideoEffects,
    getVideoToolState,
    applyVideoEffects,
  });

  window.youtubePowerToolsLogger?.log('🎨 Video tools engine ready!');
})();
