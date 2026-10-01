console.log('⚡ YouTube Power Tools popup opened!');

// STORAGE KEYS

const SHORTS_STORAGE_KEY = 'shortsCleanerEnabled';

const RECOMMENDATION_STORAGE_KEY = 'recommendationCleanerEnabled';

const FOCUS_MODE_STORAGE_KEY = 'focusModeEnabled';

// ELEMENTS

const shortsToggle = document.getElementById('shortsToggle');

const recommendationToggle = document.getElementById('recommendationToggle');

const focusToggle = document.getElementById('focusToggle');

const message = document.getElementById('message');

// STATE

let shortsEnabled = true;

let recommendationEnabled = true;

let focusEnabled = false;

// LOAD SETTINGS

async function loadSettings() {
  try {
    const result = await chrome.storage.local.get([
      SHORTS_STORAGE_KEY,
      RECOMMENDATION_STORAGE_KEY,
      FOCUS_MODE_STORAGE_KEY,
    ]);

    shortsEnabled = result[SHORTS_STORAGE_KEY] !== false;

    recommendationEnabled = result[RECOMMENDATION_STORAGE_KEY] !== false;

    focusEnabled = result[FOCUS_MODE_STORAGE_KEY] === true;

    updateUI();

    console.log('📦 Popup settings loaded:', {
      shortsEnabled,
      recommendationEnabled,
      focusEnabled,
    });
  } catch (error) {
    console.error('❌ Failed to load settings:', error);
  }
}

// UPDATE UI

function updateToggle(button, enabled) {
  button.textContent = enabled ? 'ON' : 'OFF';

  button.classList.toggle('on', enabled);

  button.classList.toggle('off', !enabled);
}

function updateUI() {
  updateToggle(shortsToggle, shortsEnabled);

  updateToggle(recommendationToggle, recommendationEnabled);

  updateToggle(focusToggle, focusEnabled);
}

// MESSAGE

function showMessage(text) {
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
  }
});

// START

loadSettings();
