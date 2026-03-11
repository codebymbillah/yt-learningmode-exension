window.DistractionBlocker = {
  isEnabled: false,
  
  init() {
    this.checkCurrentPage();
  },

  setEnabled(enabled) {
    this.isEnabled = enabled;
    this.checkCurrentPage();
  },

  checkCurrentPage() {
    if (!this.isEnabled) return;
    
    const path = window.location.pathname;
    const isHome = path === '/' || path === '';
    const isShorts = path.startsWith('/shorts');
    const isTrending = path.startsWith('/feed/trending') || path.startsWith('/feed/explore');

    if (isHome || isShorts || isTrending) {
      this.blockPage();
    } else {
      this.unblockPage();
    }
  },

  blockPage() {
    // Hide main content
    const pageManager = document.querySelector('ytd-page-manager');
    if (pageManager) pageManager.style.display = 'none';
    document.body.classList.add('learning-mode-blocked');

    // Show block message if not already present
    if (!document.getElementById('learning-mode-blocker')) {
      const blockerHtml = `
        <div class="blocker-content" style="
          position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
          background: #0f0f0f;
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          color: white; z-index: 999999; font-family: 'Inter', sans-serif;
        ">
          <h1 style="font-size: 3rem; margin-bottom: 1rem; color: #FF0000; font-weight: bold;">Stay Focused.</h1>
          <p style="font-size: 1.5rem; color: #ccc;">This page is blocked in Learning Mode.</p>
        </div>
      `;
      const blocker = DOMUtils.create('div', '', { id: 'learning-mode-blocker' }, blockerHtml);
      document.body.appendChild(blocker);
    }
  },

  unblockPage() {
    const pageManager = document.querySelector('ytd-page-manager');
    if (pageManager) pageManager.style.display = '';
    document.body.classList.remove('learning-mode-blocked');
    
    const blocker = document.getElementById('learning-mode-blocker');
    if (blocker) blocker.remove();
  }
};
