window.LearningLayout = {
  container: null,
  currentVideoId: null,

  init() {},

  async inject(videoId) {
    // Prevent duplicate injection for the same video
    const existing = document.getElementById('learning-mode-workspace');
    if (existing) {
      console.log('[YT Learning Mode] Workspace already injected.');
      return;
    }

    this.currentVideoId = videoId;

    // Find the #below element - this is YouTube's container below the player
    const below = document.getElementById('below');
    if (!below) {
      console.warn('[YT Learning Mode] #below not found, cannot inject workspace.');
      return;
    }

    this.container = document.createElement('div');
    this.container.id = 'learning-mode-workspace';

    this.container.innerHTML = `
      <div id="lm-tabs">
        <button class="lm-tab active" data-target="lm-notes">📝 Notes</button>
        <button class="lm-tab" data-target="lm-bookmarks">🔖 Bookmarks</button>
        <button class="lm-tab" data-target="lm-ai">🤖 AI Assistant</button>
        <button class="lm-tab" data-target="lm-timer">⏱ Focus Timer</button>
      </div>
      <div id="lm-panels">
        <div id="lm-notes" class="lm-panel active"></div>
        <div id="lm-bookmarks" class="lm-panel"></div>
        <div id="lm-ai" class="lm-panel"></div>
        <div id="lm-timer" class="lm-panel"></div>
      </div>
    `;

    // Insert the workspace as the FIRST child of #below
    below.insertBefore(this.container, below.firstChild);
    console.log('[YT Learning Mode] Workspace injected successfully!');
    this.attachTabListeners();

    // Initialize all panels
    if (typeof NotesPanel !== 'undefined') NotesPanel.init(videoId, document.getElementById('lm-notes'));
    if (typeof BookmarksPanel !== 'undefined') BookmarksPanel.init(videoId, document.getElementById('lm-bookmarks'));
    if (typeof AiAssistant !== 'undefined') AiAssistant.init(videoId, document.getElementById('lm-ai'));
    if (typeof FocusTimer !== 'undefined') FocusTimer.init(document.getElementById('lm-timer'));
  },

  attachTabListeners() {
    const tabs = this.container.querySelectorAll('.lm-tab');
    const panels = this.container.querySelectorAll('.lm-panel');

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        panels.forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        const target = document.getElementById(tab.dataset.target);
        if (target) target.classList.add('active');
      });
    });
  },

  remove() {
    const existing = document.getElementById('learning-mode-workspace');
    if (existing) {
      existing.remove();
      console.log('[YT Learning Mode] Workspace removed.');
    }
    this.container = null;
    this.currentVideoId = null;
  }
};
