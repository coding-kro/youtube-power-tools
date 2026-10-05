(() => {
  'use strict';

  const STORAGE_KEY = 'youtubePowerToolBookmarks';
  const MAX_BOOKMARKS = 200;

  let currentVideo = null;
  let currentVideoId = null;

  // =================================
  // LOGGER
  // =================================

  function bookmarkLog(...args) {
    window.youtubePowerToolsLogger?.log(...args);
  }

  function bookmarkWarn(...args) {
    window.youtubePowerToolsLogger?.warn(...args);
  }

  function bookmarkError(...args) {
    window.youtubePowerToolsLogger?.error(...args);
  }

  // =================================
  // VIDEO ID
  // =================================

  function getVideoId() {
    try {
      const url = new URL(window.location.href);

      if (url.pathname === '/watch') {
        return url.searchParams.get('v');
      }

      if (url.pathname.startsWith('/shorts/')) {
        return url.pathname.split('/shorts/')[1]?.split('/')[0] || null;
      }

      if (url.pathname.startsWith('/live/')) {
        return url.pathname.split('/live/')[1]?.split('/')[0] || null;
      }

      return null;
    } catch (error) {
      bookmarkError('[YPT Bookmarks] getVideoId error:', error);

      return null;
    }
  }

  // =================================
  // VIDEO
  // =================================

  function findVideo() {
    return (
      document.querySelector('#movie_player video.html5-main-video') ||
      document.querySelector('video.html5-main-video') ||
      document.querySelector('video')
    );
  }

  function detectVideo() {
    const video = findVideo();
    const videoId = getVideoId();

    currentVideo = video;
    currentVideoId = videoId;

    return {
      video,
      videoId,
    };
  }

  // =================================
  // STORAGE
  // =================================

  async function getBookmarks() {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEY);

      return Array.isArray(result[STORAGE_KEY]) ? result[STORAGE_KEY] : [];
    } catch (error) {
      bookmarkError('[YPT Bookmarks] Failed to load:', error);

      return [];
    }
  }

  async function saveBookmarks(bookmarks) {
    await chrome.storage.local.set({
      [STORAGE_KEY]: bookmarks,
    });
  }

  // =================================
  // FORMAT TIME
  // =================================

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) {
      return '0:00';
    }

    seconds = Math.max(0, Math.floor(seconds));

    const hours = Math.floor(seconds / 3600);

    const minutes = Math.floor((seconds % 3600) / 60);

    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, '0')}:${String(
        secs,
      ).padStart(2, '0')}`;
    }

    return `${minutes}:${String(secs).padStart(2, '0')}`;
  }

  // =================================
  // VIDEO TITLE
  // =================================

  function getVideoTitle() {
    const heading =
      document.querySelector('h1.ytd-watch-metadata') ||
      document.querySelector('h1');

    if (heading?.textContent?.trim()) {
      return heading.textContent.trim();
    }

    return (
      document.title.replace(/\s*-\s*YouTube\s*$/i, '').trim() ||
      'YouTube Video'
    );
  }

  // =================================
  // ADD BOOKMARK
  // =================================

  async function addBookmark(options = {}) {
    try {
      detectVideo();

      if (!currentVideo || !currentVideoId) {
        bookmarkWarn('[YPT Bookmarks] No YouTube video detected.');

        return null;
      }

      const time = Number.isFinite(options.time)
        ? options.time
        : currentVideo.currentTime || 0;

      const bookmarks = await getBookmarks();

      const bookmark = {
        id: crypto.randomUUID(),

        videoId: currentVideoId,

        title: getVideoTitle(),

        time,

        duration: Number.isFinite(currentVideo.duration)
          ? currentVideo.duration
          : 0,

        url: `https://www.youtube.com/watch?v=${encodeURIComponent(
          currentVideoId,
        )}`,

        createdAt: Date.now(),
      };

      bookmarks.unshift(bookmark);

      const limitedBookmarks = bookmarks.slice(0, MAX_BOOKMARKS);

      await saveBookmarks(limitedBookmarks);

      bookmarkLog('[YPT Bookmarks] Bookmark added:', bookmark);

      window.dispatchEvent(
        new CustomEvent('ypt-bookmarks-updated', {
          detail: {
            bookmarks: [...limitedBookmarks],
          },
        }),
      );

      return bookmark;
    } catch (error) {
      bookmarkError('[YPT Bookmarks] Failed to add bookmark:', error);

      return null;
    }
  }

  // =================================
  // REMOVE
  // =================================

  async function removeBookmark(id) {
    const bookmarks = await getBookmarks();

    const updated = bookmarks.filter((bookmark) => bookmark.id !== id);

    await saveBookmarks(updated);

    window.dispatchEvent(
      new CustomEvent('ypt-bookmarks-updated', {
        detail: {
          bookmarks: [...updated],
        },
      }),
    );

    bookmarkLog('[YPT Bookmarks] Bookmark removed:', id);

    return true;
  }

  // =================================
  // REMOVE CURRENT VIDEO
  // =================================

  async function removeCurrentVideoBookmarks() {
    detectVideo();

    if (!currentVideoId) {
      return false;
    }

    const bookmarks = await getBookmarks();

    const updated = bookmarks.filter(
      (bookmark) => bookmark.videoId !== currentVideoId,
    );

    await saveBookmarks(updated);

    return true;
  }

  // =================================
  // CURRENT VIDEO BOOKMARKS
  // =================================

  async function getCurrentVideoBookmarks() {
    detectVideo();

    if (!currentVideoId) {
      return [];
    }

    const bookmarks = await getBookmarks();

    return bookmarks.filter((bookmark) => bookmark.videoId === currentVideoId);
  }

  // =================================
  // ALL
  // =================================

  async function getAllBookmarks() {
    return getBookmarks();
  }

  // =================================
  // CHECK
  // =================================

  async function isBookmarked(videoId, time) {
    const bookmarks = await getBookmarks();

    return bookmarks.some(
      (bookmark) =>
        bookmark.videoId === videoId && Math.abs(bookmark.time - time) <= 2,
    );
  }

  // =================================
  // NAVIGATION
  // =================================

  function setupNavigationDetection() {
    const originalPushState = history.pushState;

    const originalReplaceState = history.replaceState;

    history.pushState = function (...args) {
      const result = originalPushState.apply(this, args);

      setTimeout(detectVideo, 500);

      return result;
    };

    history.replaceState = function (...args) {
      const result = originalReplaceState.apply(this, args);

      setTimeout(detectVideo, 500);

      return result;
    };

    window.addEventListener('popstate', () => {
      setTimeout(detectVideo, 500);
    });

    document.addEventListener('yt-navigate-finish', () => {
      setTimeout(() => {
        detectVideo();

        bookmarkLog('[YPT Bookmarks] YouTube navigation detected');
      }, 500);
    });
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
    addBookmark,
    removeBookmark,
    removeCurrentVideoBookmarks,
    getCurrentVideoBookmarks,
    getAllBookmarks,
    getBookmarks,
    isBookmarked,

    getCurrentVideoId: () => {
      detectVideo();

      return currentVideoId;
    },

    getCurrentVideoTime: () => {
      detectVideo();

      return currentVideo?.currentTime || 0;
    },

    formatBookmarkTime: formatTime,
  });

  // =================================
  // INITIALIZE
  // =================================

  function initialize() {
    detectVideo();

    setupNavigationDetection();

    bookmarkLog('[YPT Bookmarks] Loaded');

    setInterval(() => {
      detectVideo();
    }, 1500);
  }

  initialize();
})();
