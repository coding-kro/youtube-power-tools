console.log('⚡ YouTube Power Tools popup opened!');

// STORAGE KEYS

const SHORTS_STORAGE_KEY = 'shortsCleanerEnabled';

const RECOMMENDATION_STORAGE_KEY = 'recommendationCleanerEnabled';

const FOCUS_MODE_STORAGE_KEY = 'focusModeEnabled';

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

const message = document.getElementById('message');

// STATE

let shortsEnabled = true;

let recommendationEnabled = true;

let focusEnabled = false;

let uiControls = {
  hideComments: false,
  hideDescription: false,
  hideTranscript: false,
  hideLiveChat: false,
  hideVideoDetails: false,
};

// LOAD SETTINGS

async function loadSettings() {
  try {
    const result = await chrome.storage.local.get([
      SHORTS_STORAGE_KEY,
      RECOMMENDATION_STORAGE_KEY,
      FOCUS_MODE_STORAGE_KEY,
      UI_CONTROLS_STORAGE_KEY,
    ]);

    // Shorts Cleaner
    shortsEnabled = result[SHORTS_STORAGE_KEY] !== false;

    // Recommendation Cleaner
    recommendationEnabled = result[RECOMMENDATION_STORAGE_KEY] !== false;

    // Focus Mode
    focusEnabled = result[FOCUS_MODE_STORAGE_KEY] === true;

    // UI Controls
    uiControls = {
      hideComments: false,
      hideDescription: false,
      hideTranscript: false,
      hideLiveChat: false,
      hideVideoDetails: false,
      ...(result[UI_CONTROLS_STORAGE_KEY] || {}),
    };

    updateUI();

    console.log('📦 Popup settings loaded:', {
      shortsEnabled,
      recommendationEnabled,
      focusEnabled,
      uiControls,
    });
  } catch (error) {
    console.error('❌ Failed to load settings:', error);
  }
}

// UPDATE TOGGLE UI

function updateToggle(button, enabled) {
  if (!button) return;

  button.textContent = enabled ? 'ON' : 'OFF';

  button.classList.toggle('on', enabled);

  button.classList.toggle('off', !enabled);
}

// UPDATE ALL UI

function updateUI() {
  // Existing controls

  updateToggle(shortsToggle, shortsEnabled);

  updateToggle(recommendationToggle, recommendationEnabled);

  updateToggle(focusToggle, focusEnabled);

  // Day 14 UI Controls

  updateToggle(commentsToggle, uiControls.hideComments);

  updateToggle(descriptionToggle, uiControls.hideDescription);

  updateToggle(transcriptToggle, uiControls.hideTranscript);

  updateToggle(liveChatToggle, uiControls.hideLiveChat);

  updateToggle(videoDetailsToggle, uiControls.hideVideoDetails);
}

// MESSAGE

function showMessage(text) {
  if (!message) return;

  message.textContent = text;

  clearTimeout(showMessage.timer);

  showMessage.timer = setTimeout(() => {
    message.textContent = '';
  }, 1200);
}

// SHORTS TOGGLE

shortsToggle.addEventListener('click', async () => {
  shortsEnabled = !shortsEnabled;

  try {
    await chrome.storage.local.set({
      [SHORTS_STORAGE_KEY]: shortsEnabled,
    });

    updateUI();

    showMessage(`Shorts Cleaner ${shortsEnabled ? 'enabled' : 'disabled'}`);

    console.log(`🧹 Shorts Cleaner ${shortsEnabled ? 'ON' : 'OFF'}`);
  } catch (error) {
    console.error('❌ Failed to update Shorts Cleaner:', error);

    // Revert local state if save failed
    shortsEnabled = !shortsEnabled;

    updateUI();
  }
});

// RECOMMENDATION TOGGLE

recommendationToggle.addEventListener('click', async () => {
  recommendationEnabled = !recommendationEnabled;

  try {
    await chrome.storage.local.set({
      [RECOMMENDATION_STORAGE_KEY]: recommendationEnabled,
    });

    updateUI();

    showMessage(
      `Recommendation Cleaner ${
        recommendationEnabled ? 'enabled' : 'disabled'
      }`,
    );

    console.log(
      `🎯 Recommendation Cleaner ${recommendationEnabled ? 'ON' : 'OFF'}`,
    );
  } catch (error) {
    console.error('❌ Failed to update Recommendation Cleaner:', error);

    // Revert local state if save failed
    recommendationEnabled = !recommendationEnabled;

    updateUI();
  }
});

// FOCUS MODE TOGGLE

focusToggle.addEventListener('click', async () => {
  focusEnabled = !focusEnabled;

  try {
    await chrome.storage.local.set({
      [FOCUS_MODE_STORAGE_KEY]: focusEnabled,
    });

    updateUI();

    showMessage(`Focus Mode ${focusEnabled ? 'enabled' : 'disabled'}`);

    console.log(`🎯 Focus Mode ${focusEnabled ? 'ON' : 'OFF'}`);
  } catch (error) {
    console.error('❌ Failed to update Focus Mode:', error);

    // Revert local state if save failed
    focusEnabled = !focusEnabled;

    updateUI();
  }
});

// UI CONTROL TOGGLE HELPER

async function toggleUIControl(control) {
  if (!Object.prototype.hasOwnProperty.call(uiControls, control)) {
    console.warn(`⚠️ Unknown UI control: ${control}`);

    return;
  }

  // Change state
  uiControls[control] = !uiControls[control];

  try {
    // Save all UI control settings
    await chrome.storage.local.set({
      [UI_CONTROLS_STORAGE_KEY]: uiControls,
    });

    updateUI();

    const controlNames = {
      hideComments: 'Comments',

      hideDescription: 'Description',

      hideTranscript: 'Transcript',

      hideLiveChat: 'Live Chat',

      hideVideoDetails: 'Video Details',
    };

    const controlName = controlNames[control] || control;

    showMessage(`${controlName} ${uiControls[control] ? 'hidden' : 'shown'}`);

    console.log(`💬 ${controlName} ${uiControls[control] ? 'ON' : 'OFF'}`);
  } catch (error) {
    console.error(`❌ Failed to update ${control}:`, error);

    // Revert state if saving failed
    uiControls[control] = !uiControls[control];

    updateUI();
  }
}

// HIDE COMMENTS

commentsToggle.addEventListener('click', () => {
  toggleUIControl('hideComments');
});

// HIDE DESCRIPTION

descriptionToggle.addEventListener('click', () => {
  toggleUIControl('hideDescription');
});

// HIDE TRANSCRIPT

transcriptToggle.addEventListener('click', () => {
  toggleUIControl('hideTranscript');
});

// HIDE LIVE CHAT

liveChatToggle.addEventListener('click', () => {
  toggleUIControl('hideLiveChat');
});

// HIDE VIDEO DETAILS

videoDetailsToggle.addEventListener('click', () => {
  toggleUIControl('hideVideoDetails');
});

// START

loadSettings();
