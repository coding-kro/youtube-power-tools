(() => {
  function log(...args) {
    if (!window.youtubePowerToolsDebug) {
      return;
    }

    console.log('[YPT]', ...args);
  }

  function warn(...args) {
    if (!window.youtubePowerToolsDebug) {
      return;
    }

    console.warn('[YPT]', ...args);
  }

  function error(...args) {
    console.error('[YPT]', ...args);
  }

  window.youtubePowerToolsLogger = {
    log,
    warn,
    error,
  };
})();
