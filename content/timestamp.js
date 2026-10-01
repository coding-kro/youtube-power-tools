console.log('⏱️ YouTube Power Tools timestamp engine loaded!');

function getTimestampVideo() {
  return document.querySelector('video');
}

function getCurrentTimestamp() {
  const video = getTimestampVideo();

  if (!video) {
    console.log('❌ No video found');
    return null;
  }

  const currentTime = video.currentTime;

  if (!Number.isFinite(currentTime)) {
    console.log('⚠️ Current time is not available');
    return null;
  }

  return Math.floor(currentTime);
}

function formatTimestamp(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(
      remainingSeconds,
    ).padStart(2, '0')}`;
  }

  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
}

function getFormattedTimestamp() {
  const timestamp = getCurrentTimestamp();

  if (timestamp === null) {
    return null;
  }

  return formatTimestamp(timestamp);
}

function getYouTubeTimestampUrl() {
  const timestamp = getCurrentTimestamp();

  if (timestamp === null) {
    return null;
  }

  const url = new URL(window.location.href);

  // Remove playlist/radio parameters.
  url.searchParams.delete('list');
  url.searchParams.delete('start_radio');

  // Add timestamp.
  url.searchParams.set('t', `${timestamp}s`);

  return url.toString();
}

async function copyTimestampUrl() {
  const timestamp = getCurrentTimestamp();

  if (timestamp === null) {
    return;
  }

  const url = getYouTubeTimestampUrl();

  if (!url) {
    console.log('❌ Unable to create timestamp URL');
    return;
  }

  try {
    await navigator.clipboard.writeText(url);

    console.log(`📋 Timestamp URL copied: ${formatTimestamp(timestamp)}`);

    console.log(url);
  } catch (error) {
    console.error('❌ Failed to copy timestamp URL:', error);
  }
}

window.youtubePowerTools = {
  ...(window.youtubePowerTools || {}),
  getCurrentTimestamp,
  formatTimestamp,
  getFormattedTimestamp,
  getYouTubeTimestampUrl,
  copyTimestampUrl,
};

document.addEventListener(
  'keydown',
  async (event) => {
    if (event.key === 'F7') {
      event.preventDefault();

      const timestamp = getCurrentTimestamp();
      const formatted = getFormattedTimestamp();
      const url = getYouTubeTimestampUrl();

      console.log('⏱️ Timestamp:', timestamp);
      console.log('🕐 Formatted:', formatted);
      console.log('🔗 Timestamp URL:', url);

      await copyTimestampUrl();
    }
  },
  true,
);

console.log('⏱️ Timestamp engine ready!');
