window.YouTubeObserver = {
  isEnabled: false,
  observer: null,

  // Updated selectors based on current YouTube DOM structure
  selectorsToHide: [
    // Right sidebar on watch page
    '#secondary',
    '#secondary-inner',
    // Comments section
    'ytd-comments#comments',
    // Autoplay endscreen
    '.ytp-endscreen-content',
    // Shorts shelf on homepage / search
    'ytd-reel-shelf-renderer',
    // Masthead ad
    '#masthead-ad',
    // Promoted (sponsored) content
    'ytd-promoted-sparkles-web-renderer',
    'ytd-promoted-video-renderer',
    // Channel ads sidebar
    'ytd-action-companion-ad-renderer',
    // Homepage video feed (when browsing YouTube home)
    'ytd-browse[page-subtype="home"] ytd-rich-grid-renderer'
  ],

  init() {
    // Create a single persistent observer that can be connected/disconnected
    this.observer = new MutationObserver(() => {
      if (this.isEnabled) {
        this.hideElements();
      }
    });
    console.log('[YT Learning Mode] YouTubeObserver initialized.');
  },

  setEnabled(enabled) {
    this.isEnabled = enabled;

    if (enabled) {
      this.hideElements();
      // Observe DOM changes so YouTube can't re-add elements
      this.observer.observe(document.body, {
        childList: true,
        subtree: true
      });
      document.documentElement.classList.add('yt-learning-mode');
      console.log('[YT Learning Mode] Observer started.');
    } else {
      this.observer.disconnect();
      this.showElements();
      document.documentElement.classList.remove('yt-learning-mode');
      console.log('[YT Learning Mode] Observer stopped.');
    }
  },

  hideElements() {
    this.selectorsToHide.forEach(selector => {
      try {
        document.querySelectorAll(selector).forEach(el => {
          el.setAttribute('data-lm-hidden', 'true');
          el.style.setProperty('display', 'none', 'important');
        });
      } catch (e) {
        // Ignore invalid CSS selectors
      }
    });
  },

  showElements() {
    document.querySelectorAll('[data-lm-hidden="true"]').forEach(el => {
      el.removeAttribute('data-lm-hidden');
      el.style.removeProperty('display');
    });
  }
};
