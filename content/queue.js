(() => {
  'use strict';

  const YPT_QUEUE_STORAGE_KEY = 'youtubePowerToolQueue';

  let yptQueue = [];

  // =================================
  // LOGGER
  // =================================

  function queueLog(...args) {
    window.youtubePowerToolsLogger?.log(...args);
  }

  function queueWarn(...args) {
    window.youtubePowerToolsLogger?.warn(...args);
  }

  function queueError(...args) {
    window.youtubePowerToolsLogger?.error(...args);
  }

  // =================================
  // STORAGE
  // =================================

  async function loadQueue() {
    try {
      const result = await chrome.storage.local.get(YPT_QUEUE_STORAGE_KEY);

      yptQueue = Array.isArray(result[YPT_QUEUE_STORAGE_KEY])
        ? result[YPT_QUEUE_STORAGE_KEY]
        : [];

      queueLog('📋 Queue loaded:', yptQueue);

      return yptQueue;
    } catch (error) {
      queueError('❌ Failed to load queue:', error);

      yptQueue = [];

      return [];
    }
  }

  async function saveQueue() {
    try {
      await chrome.storage.local.set({
        [YPT_QUEUE_STORAGE_KEY]: yptQueue,
      });

      queueLog(
        '💾 Queue saved:',
        yptQueue.map((item) => item.title),
      );

      window.dispatchEvent(
        new CustomEvent('ypt-queue-updated', {
          detail: {
            queue: [...yptQueue],
          },
        }),
      );

      return true;
    } catch (error) {
      queueError('❌ Failed to save queue:', error);

      return false;
    }
  }

  // =================================
  // CURRENT VIDEO
  // =================================

  function getCurrentQueueVideo() {
    try {
      const url = new URL(window.location.href);

      let videoId = null;

      if (url.pathname === '/watch') {
        videoId = url.searchParams.get('v');
      }

      if (url.pathname.startsWith('/shorts/')) {
        videoId = url.pathname.split('/shorts/')[1]?.split('/')[0] || null;
      }

      if (url.pathname.startsWith('/live/')) {
        videoId = url.pathname.split('/live/')[1]?.split('/')[0] || null;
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
    } catch (error) {
      queueError('❌ Failed to detect current queue video:', error);

      return null;
    }
  }

  // =================================
  // TITLE
  // =================================

  function getCurrentVideoTitle() {
    const titleElement =
      document.querySelector('h1.ytd-watch-metadata') ||
      document.querySelector('h1.title') ||
      document.querySelector('h1');

    return titleElement?.textContent?.trim() || 'YouTube Video';
  }

  // =================================
  // ADD
  // =================================

  async function addToQueue() {
    const current = getCurrentQueueVideo();

    if (!current) {
      queueWarn('📋 No YouTube video detected');

      return false;
    }

    const alreadyExists = yptQueue.some(
      (item) => item.videoId === current.videoId,
    );

    if (alreadyExists) {
      queueWarn('📋 Video already exists in queue');

      return false;
    }

    const queueItem = {
      id: crypto.randomUUID(),

      videoId: current.videoId,

      title: getCurrentVideoTitle(),

      url: `https://www.youtube.com/watch?v=${encodeURIComponent(
        current.videoId,
      )}`,

      addedAt: Date.now(),
    };

    yptQueue.push(queueItem);

    const saved = await saveQueue();

    if (!saved) {
      return false;
    }

    queueLog('📋 Added to queue:', queueItem);

    return true;
  }

  // =================================
  // REMOVE
  // =================================

  async function removeFromQueue(queueId) {
    const oldLength = yptQueue.length;

    yptQueue = yptQueue.filter((item) => item.id !== queueId);

    if (yptQueue.length === oldLength) {
      return false;
    }

    const saved = await saveQueue();

    if (!saved) {
      return false;
    }

    queueLog('🗑️ Removed from queue:', queueId);

    return true;
  }

  // =================================
  // CLEAR
  // =================================

  async function clearQueue() {
    yptQueue = [];

    const saved = await saveQueue();

    if (!saved) {
      return false;
    }

    queueLog('🧹 Queue cleared');

    return true;
  }

  // =================================
  // GET
  // =================================

  function getQueue() {
    return [...yptQueue];
  }

  // =================================
  // PLAY
  // =================================

  function playQueueItem(queueId) {
    const item = yptQueue.find((queueItem) => queueItem.id === queueId);

    if (!item) {
      queueWarn('⚠️ Queue item not found');

      return false;
    }

    window.location.href = item.url;

    return true;
  }

  // =================================
  // MOVE
  // =================================

  async function moveQueueItem(queueId, direction) {
    const index = yptQueue.findIndex((item) => item.id === queueId);

    if (index === -1) {
      return null;
    }

    const newIndex = index + Number(direction);

    if (newIndex < 0 || newIndex >= yptQueue.length) {
      return null;
    }

    [yptQueue[index], yptQueue[newIndex]] = [
      yptQueue[newIndex],
      yptQueue[index],
    ];

    const saved = await saveQueue();

    if (!saved) {
      queueError('❌ Failed to save reordered queue');

      return null;
    }

    return [...yptQueue];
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
    addToQueue,
    removeFromQueue,
    clearQueue,
    getQueue,
    playQueueItem,
    moveQueueItem,
  });

  // =================================
  // INITIALIZE
  // =================================

  loadQueue();

  queueLog('📋 Queue system ready');
})();
