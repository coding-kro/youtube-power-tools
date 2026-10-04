console.log('📋 YouTube Power Tools queue loaded');

const YPT_QUEUE_STORAGE_KEY = 'youtubePowerToolQueue';

let yptQueue = [];

//  STORAGE

async function loadQueue() {
  try {
    const result = await chrome.storage.local.get(YPT_QUEUE_STORAGE_KEY);

    yptQueue = Array.isArray(result[YPT_QUEUE_STORAGE_KEY])
      ? result[YPT_QUEUE_STORAGE_KEY]
      : [];

    console.log('📋 Queue loaded:', yptQueue);
    return yptQueue;
  } catch (error) {
    console.error('❌ Failed to load queue:', error);
    yptQueue = [];
    return [];
  }
}

async function saveQueue() {
  try {
    await chrome.storage.local.set({
      [YPT_QUEUE_STORAGE_KEY]: yptQueue,
    });

    console.log(
      '💾 Queue saved:',
      yptQueue.map((item) => item.title),
    );

    // Notify controls.js immediately.
    window.dispatchEvent(
      new CustomEvent('ypt-queue-updated', {
        detail: {
          queue: [...yptQueue],
        },
      }),
    );

    console.log('📢 Queue update event dispatched');

    return true;
  } catch (error) {
    console.error('❌ Failed to save queue:', error);
    return false;
  }
}

//  VIDEO DETECTION

function getCurrentQueueVideo() {
  const url = new URL(window.location.href);

  let videoId = null;

  if (url.pathname === '/watch') {
    videoId = url.searchParams.get('v');
  }

  if (url.pathname.startsWith('/shorts/')) {
    videoId = url.pathname.split('/shorts/')[1]?.split('/')[0];
  }

  if (url.pathname.startsWith('/live/')) {
    videoId = url.pathname.split('/live/')[1]?.split('/')[0];
  }

  if (!videoId) {
    return null;
  }

  const video =
    document.querySelector('#movie_player video.html5-main-video') ||
    document.querySelector('video.html5-main-video') ||
    document.querySelector('video');

  return {
    videoId,
    video,
  };
}

function getCurrentVideoTitle() {
  const titleElement =
    document.querySelector('h1.ytd-watch-metadata') ||
    document.querySelector('h1.title') ||
    document.querySelector('h1');

  return titleElement?.textContent?.trim() || 'YouTube Video';
}

//  ADD VIDEO

async function addToQueue() {
  const current = getCurrentQueueVideo();

  if (!current) {
    console.log('📋 No YouTube video detected');
    return false;
  }

  const alreadyExists = yptQueue.some(
    (item) => item.videoId === current.videoId,
  );

  if (alreadyExists) {
    console.log('📋 Video already exists in queue');
    return false;
  }

  const queueItem = {
    id: crypto.randomUUID(),
    videoId: current.videoId,
    title: getCurrentVideoTitle(),
    url: `https://www.youtube.com/watch?v=${current.videoId}`,
    addedAt: Date.now(),
  };

  yptQueue.push(queueItem);

  await saveQueue();

  console.log('📋 Added to queue:', queueItem);

  return true;
}

//  REMOVE VIDEO

async function removeFromQueue(queueId) {
  const oldLength = yptQueue.length;

  yptQueue = yptQueue.filter((item) => item.id !== queueId);

  if (yptQueue.length === oldLength) {
    return false;
  }

  await saveQueue();

  console.log('🗑️ Removed from queue:', queueId);

  return true;
}

//  CLEAR QUEUE

async function clearQueue() {
  yptQueue = [];

  await saveQueue();

  console.log('🧹 Queue cleared');

  return true;
}

//  GET QUEUE

function getQueue() {
  return [...yptQueue];
}

//  PLAY QUEUED VIDEO

function playQueueItem(queueId) {
  const item = yptQueue.find((queueItem) => queueItem.id === queueId);

  if (!item) {
    console.log('⚠️ Queue item not found');
    return false;
  }

  window.location.href = item.url;

  return true;
}

//  MOVE ITEM

async function moveQueueItem(queueId, direction) {
  const index = yptQueue.findIndex((item) => item.id === queueId);

  if (index === -1) {
    return null;
  }

  const newIndex = index + direction;

  if (newIndex < 0 || newIndex >= yptQueue.length) {
    return null;
  }

  [yptQueue[index], yptQueue[newIndex]] = [yptQueue[newIndex], yptQueue[index]];

  const saved = await saveQueue();

  if (!saved) {
    console.error('❌ Failed to save reordered queue');

    return null;
  }

  console.log('🔄 Queue reordered:', yptQueue);

  return [...yptQueue];
}

//  GLOBAL API

if (!window.youtubePowerTools || typeof window.youtubePowerTools !== 'object') {
  window.youtubePowerTools = {};
}

Object.assign(window.youtubePowerTools, {
  addToQueue,
  removeFromQueue,
  clearQueue,
  getQueue,
  playQueueItem,
  moveQueueItem,
});

loadQueue();

console.log('📋 Queue system ready');
