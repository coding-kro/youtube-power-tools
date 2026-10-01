// YouTube Power Tools
// Popup

const SHORTS_STORAGE_KEY = 'shortsCleanerEnabled';

const RECOMMENDATION_STORAGE_KEY = 'recommendationCleanerEnabled';

const FOCUS_STORAGE_KEY = 'focusModeEnabled';

const UI_CONTROLS_STORAGE_KEY = 'uiControlsSettings';

// ELEMENTS

const shortsToggle = document.getElementById('shortsToggle');

const recommendationToggle = document.getElementById('recommendationToggle');

const focusToggle = document.getElementById('focusToggle');

const commentsToggle = document.getElementById('commentsToggle');

const descriptionToggle = document.getElementById('descriptionToggle');

const transcriptToggle = document.getElementById('transcriptToggle');

const liveChatToggle = document.getElementById('liveChatToggle');

const videoDetailsToggle = document.getElementById('videoDetailsToggle');

const miniPlayerButton = document.getElementById('miniPlayerButton');

const message = document.getElementById('message');

// MESSAGE

function showMessage(text, type = 'success') {
  if (!message) {
    return;
  }

  message.textContent = text;

  message.className = `message ${type}`;

  setTimeout(() => {
    if (message.textContent === text) {
      message.textContent = '';
      message.className = 'message';
    }
  }, 2500);
}

// ACTIVE YOUTUBE TAB

async function getActiveYouTubeTab() {
  const tabs = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });

  const tab = tabs[0];

  if (!tab?.id) {
    return null;
  }

  const isYouTube =
    tab.url &&
    (tab.url.startsWith('https://www.youtube.com/') ||
      tab.url.startsWith('https://m.youtube.com/'));

  if (!isYouTube) {
    return null;
  }

  return tab;
}

// SEND MESSAGE

async function sendToActiveYouTubeTab(type, extra = {}) {
  const tab = await getActiveYouTubeTab();

  if (!tab) {
    showMessage('Open a YouTube video first.', 'error');

    return null;
  }

  try {
    return await chrome.tabs.sendMessage(tab.id, {
      type,
      ...extra,
    });
  } catch (error) {
    console.error('[YPT Popup]', error);

    showMessage('Refresh the YouTube tab and try again.', 'error');

    return null;
  }
}

// LOAD SETTINGS

async function loadSettings() {
  const stored = await chrome.storage.local.get([
    SHORTS_STORAGE_KEY,
    RECOMMENDATION_STORAGE_KEY,
    FOCUS_STORAGE_KEY,
    UI_CONTROLS_STORAGE_KEY,
  ]);

  shortsToggle.checked = stored[SHORTS_STORAGE_KEY] !== false;

  recommendationToggle.checked = stored[RECOMMENDATION_STORAGE_KEY] !== false;

  focusToggle.checked = stored[FOCUS_STORAGE_KEY] === true;

  const uiSettings = stored[UI_CONTROLS_STORAGE_KEY] || {};

  commentsToggle.checked = uiSettings.hideComments === true;

  descriptionToggle.checked = uiSettings.hideDescription === true;

  transcriptToggle.checked = uiSettings.hideTranscript === true;

  liveChatToggle.checked = uiSettings.hideLiveChat === true;

  videoDetailsToggle.checked = uiSettings.hideVideoDetails === true;
}

// SHORTS

shortsToggle.addEventListener('change', async () => {
  const enabled = shortsToggle.checked;

  await chrome.storage.local.set({
    [SHORTS_STORAGE_KEY]: enabled,
  });

  await sendToActiveYouTubeTab('YPT_SET_SHORTS_CLEANER', {
    enabled,
  });

  showMessage(`Shorts Cleaner ${enabled ? 'enabled' : 'disabled'}`);
});

// RECOMMENDATIONS

recommendationToggle.addEventListener('change', async () => {
  const enabled = recommendationToggle.checked;

  await chrome.storage.local.set({
    [RECOMMENDATION_STORAGE_KEY]: enabled,
  });

  await sendToActiveYouTubeTab('YPT_SET_RECOMMENDATION_CLEANER', {
    enabled,
  });

  showMessage(`Recommendation Cleaner ${enabled ? 'enabled' : 'disabled'}`);
});

// FOCUS MODE

focusToggle.addEventListener('change', async () => {
  const enabled = focusToggle.checked;

  await chrome.storage.local.set({
    [FOCUS_STORAGE_KEY]: enabled,
  });

  await sendToActiveYouTubeTab('YPT_SET_FOCUS_MODE', {
    enabled,
  });

  showMessage(`Focus Mode ${enabled ? 'enabled' : 'disabled'}`);
});

// UI CONTROL

async function toggleUIControl(key, enabled) {
  const stored = await chrome.storage.local.get(UI_CONTROLS_STORAGE_KEY);

  const settings = stored[UI_CONTROLS_STORAGE_KEY] || {};

  settings[key] = enabled;

  await chrome.storage.local.set({
    [UI_CONTROLS_STORAGE_KEY]: settings,
  });

  await sendToActiveYouTubeTab('YPT_SET_UI_CONTROL', {
    key,
    enabled,
  });
}

// COMMENTS

commentsToggle.addEventListener('change', async () => {
  await toggleUIControl('hideComments', commentsToggle.checked);

  showMessage(`Comments ${commentsToggle.checked ? 'hidden' : 'shown'}`);
});

// DESCRIPTION

descriptionToggle.addEventListener('change', async () => {
  await toggleUIControl('hideDescription', descriptionToggle.checked);

  showMessage(`Description ${descriptionToggle.checked ? 'hidden' : 'shown'}`);
});

// TRANSCRIPT

transcriptToggle.addEventListener('change', async () => {
  await toggleUIControl('hideTranscript', transcriptToggle.checked);

  showMessage(`Transcript ${transcriptToggle.checked ? 'hidden' : 'shown'}`);
});

// LIVE CHAT

liveChatToggle.addEventListener('change', async () => {
  await toggleUIControl('hideLiveChat', liveChatToggle.checked);

  showMessage(`Live Chat ${liveChatToggle.checked ? 'hidden' : 'shown'}`);
});

// VIDEO DETAILS

videoDetailsToggle.addEventListener('change', async () => {
  await toggleUIControl('hideVideoDetails', videoDetailsToggle.checked);

  showMessage(
    `Video Details ${videoDetailsToggle.checked ? 'hidden' : 'shown'}`,
  );
});

// MINI PLAYER

miniPlayerButton.addEventListener('click', async () => {
  miniPlayerButton.disabled = true;

  miniPlayerButton.classList.add('loading');

  try {
    const response = await sendToActiveYouTubeTab('YPT_TOGGLE_MINI_PLAYER');

    if (response?.success) {
      showMessage('Mini Player opened.');
    } else {
      showMessage(
        'Mini Player could not open. Check the YouTube console.',
        'error',
      );
    }
  } catch (error) {
    console.error('[YPT Popup] Mini Player:', error);

    showMessage('Mini Player failed to open.', 'error');
  } finally {
    miniPlayerButton.disabled = false;

    miniPlayerButton.classList.remove('loading');
  }
});

// INITIALIZE

loadSettings().catch((error) => {
  console.error('[YPT Popup] Settings:', error);
});
