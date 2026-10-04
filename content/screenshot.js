window.youtubePowerToolsLogger?.log(
  '📸 YouTube Power Tools screenshot engine loaded!',
);

function getScreenshotVideo() {
  return document.querySelector('video');
}

function captureScreenshot() {
  const video = getScreenshotVideo();

  if (!video) {
    window.youtubePowerToolsLogger?.warn('❌ No video found');
    return;
  }

  if (!video.videoWidth || !video.videoHeight) {
    window.youtubePowerToolsLogger?.warn(
      '⚠️ Video dimensions are not available yet',
    );
    return;
  }

  const canvas = document.createElement('canvas');

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const context = canvas.getContext('2d');

  if (!context) {
    window.youtubePowerToolsLogger?.error('❌ Unable to create canvas context');
    return;
  }

  context.drawImage(video, 0, 0, canvas.width, canvas.height);

  canvas.toBlob((blob) => {
    if (!blob) {
      window.youtubePowerToolsLogger?.error('❌ Failed to create screenshot');
      return;
    }

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download = `youtube-screenshot-${Date.now()}.png`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

    window.youtubePowerToolsLogger?.log('📸 Screenshot captured successfully');
  }, 'image/png');
}

window.youtubePowerTools = {
  ...(window.youtubePowerTools || {}),
  captureScreenshot,
};

window.youtubePowerToolsLogger?.log('📸 Screenshot engine ready!');
