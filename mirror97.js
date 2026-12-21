'use strict';
(() => {
  const button = document.getElementById('copy-backup97');
  const status = document.getElementById('status-backup97');
  if (button && status) {
    // Each page embeds its own fixed destination. Do not copy the current URL or form values.
    const dest = button.dataset.backup;
    if (dest && /^https:\/\/addmorddwssd\.github\.io\/quantelligence\/(?:[a-z0-9-]+\/)*$/.test(dest)) {
      button.hidden = false;
      let timer;
      button.addEventListener('click', async () => {
        clearTimeout(timer);
        try {
          await navigator.clipboard.writeText(dest);
          status.textContent = 'Backup link copied';
          timer = setTimeout(() => { status.textContent = ''; }, 3500);
        } catch {
          status.textContent = dest;
        }
      });
    }
  }
  const privacy = document.querySelector('details#privacy');
  if (privacy) {
    const reveal = () => { if (location.hash === '#privacy') privacy.open = true; };
    window.addEventListener('hashchange', reveal);
    document.querySelectorAll('a[href="#privacy"]').forEach(link => {
      link.addEventListener('click', () => { privacy.open = true; });
    });
    reveal();
  }
})();
