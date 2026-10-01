console.log('📸 YouTube Power Tools screenshot engine loaded!');

function getScreenshotVideo() {
  return document.querySelector('video');
}

function captureScreenshot() {
  const video = getScreenshotVideo();

  if (!video) {
    console.log('❌ No video found');
    return;
  }

  if (!video.videoWidth || !video.videoHeight) {
    console.log('⚠️ Video dimensions are not available yet');
    return;
  }

  const canvas = document.createElement('canvas');

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const context = canvas.getContext('2d');

  if (!context) {
    console.log('❌ Unable to create canvas context');
    return;
  }

  context.drawImage(video, 0, 0, canvas.width, canvas.height);

  canvas.toBlob((blob) => {
    if (!blob) {
      console.log('❌ Failed to create screenshot');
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

    console.log('📸 Screenshot captured successfully');
  }, 'image/png');
}

window.youtubePowerTools = {
  ...(window.youtubePowerTools || {}),
  captureScreenshot,
};

document.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'F8') {
      event.preventDefault();
      captureScreenshot();
    }
  },
  true,
);

console.log('📸 Screenshot engine ready!');
