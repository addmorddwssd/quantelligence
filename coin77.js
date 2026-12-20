/* The coin follows the existing page motion control. Keep the still image
   visible until playback starts, including on browsers without observers. */
(() => {
  'use strict';
  const scene = document.querySelector('.coin77');
  const video = scene?.querySelector('video');
  const control = document.querySelector('.motion63');
  if (!video?.dataset.src || !control || !window.MutationObserver || !window.IntersectionObserver) return;

  const connection = navigator.connection;
  let visible = false, onPage = true, optedIn = false;
  let requested = false, blocked = false, generation = 0;

  function fallback() {
    ++generation;
    blocked = true;
    requested = false;
    video.dataset.ready = 'false';
    if (!video.paused) video.pause();
  }

  function sync() {
    const run = visible && onPage && !document.hidden && !blocked &&
      control.dataset.still === 'false' && (optedIn || !connection?.saveData);
    if (run === requested) return;
    requested = run;
    const attempt = ++generation;
    if (!run) {
      video.pause();
      return;
    }
    try {
      video.muted = true;
      if (!video.getAttribute('src') || video.error) video.src = video.dataset.src;
      video.play()?.catch(() => {
        // A fast scroll or pause can cancel an earlier play request.
        if (attempt === generation) fallback();
      });
    } catch { fallback(); }
  }

  video.addEventListener('playing', () => {
    if (requested && !video.paused && !video.error) video.dataset.ready = 'true';
  });
  video.addEventListener('error', fallback);
  // Capture before the shared controller toggles the button's state.
  control.addEventListener('click', () => {
    if (control.dataset.still === 'true') {
      optedIn = true;
      blocked = false;
    }
  }, true);
  new MutationObserver(sync).observe(control, {attributeFilter: ['data-still']});
  new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].isIntersecting;
    sync();
  }).observe(scene);
  document.addEventListener('visibilitychange', sync);
  connection?.addEventListener?.('change', sync);
  window.addEventListener('pagehide', () => { onPage = false; sync(); });
  window.addEventListener('pageshow', () => { onPage = true; sync(); });
})();
