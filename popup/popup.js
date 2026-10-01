console.log('⚡ YouTube Power Tools popup opened!');

const SHORTS_STORAGE_KEY = 'shortsCleanerEnabled';

const shortsToggle = document.getElementById('shortsToggle');

const shortsStatus = document.getElementById('shortsStatus');

// ============================================================
// LOAD CURRENT SETTING
// ============================================================

async function loadShortsSetting() {
  try {
    const result = await chrome.storage.local.get(SHORTS_STORAGE_KEY);

    // Default = ON
    const enabled = result[SHORTS_STORAGE_KEY] !== false;

    shortsToggle.checked = enabled;

    updateStatus(enabled);
  } catch (error) {
    console.error('❌ Failed to load Shorts setting:', error);

    shortsStatus.textContent = 'Unable to load setting';
  }
}

// ============================================================
// UPDATE STATUS TEXT
// ============================================================

function updateStatus(enabled) {
  shortsStatus.textContent = enabled
    ? 'Shorts are hidden'
    : 'Shorts are visible';
}

// ============================================================
// TOGGLE CHANGE
// ============================================================

shortsToggle.addEventListener('change', async () => {
  const enabled = shortsToggle.checked;

  updateStatus(enabled);

  try {
    await chrome.storage.local.set({
      [SHORTS_STORAGE_KEY]: enabled,
    });

    console.log(`🧹 Shorts Cleaner: ${enabled ? 'ON' : 'OFF'}`);

    // ------------------------------------------------------
    // Tell the active YouTube tab to update immediately
    // ------------------------------------------------------

    const tabs = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });

    const activeTab = tabs[0];

    if (activeTab?.id && activeTab.url?.includes('youtube.com')) {
      try {
        await chrome.tabs.sendMessage(activeTab.id, {
          type: 'YPT_SHORTS_CLEANER_CHANGED',
          enabled,
        });
      } catch (error) {
        // Content script may not be ready.
        console.log('ℹ️ Could not send update to YouTube tab');
      }
    }
  } catch (error) {
    console.error('❌ Failed to save Shorts setting:', error);
  }
});

// ============================================================
// START
// ============================================================

loadShortsSetting();
