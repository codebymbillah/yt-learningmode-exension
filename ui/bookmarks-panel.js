window.BookmarksPanel = {
  container: null,
  videoId: null,

  async init(videoId, container) {
    this.videoId = videoId;
    this.container = container;
    this.render();
    await this.loadBookmarks();
  },

  render() {
    this.container.innerHTML = `
      <div style="margin-bottom: 16px;">
        <div class="lm-flex-row">
          <input type="text" id="lm-bookmark-label" class="lm-input" placeholder="Bookmark label (e.g. Important formula)" style="margin-bottom: 0;">
          <button id="lm-add-bookmark-btn" class="lm-btn" style="white-space: nowrap;">Bookmark Moment</button>
        </div>
      </div>
      <div id="lm-bookmarks-list" class="lm-list"></div>
    `;

    document.getElementById('lm-add-bookmark-btn').addEventListener('click', () => this.addBookmark());
  },

  async loadBookmarks() {
    const bookmarks = await StorageManager.getBookmarks(this.videoId);
    this.renderBookmarksList(bookmarks);
  },

  renderBookmarksList(bookmarks) {
    const list = document.getElementById('lm-bookmarks-list');
    list.innerHTML = '';
    
    if (bookmarks.length === 0) {
      list.innerHTML = '<div style="color: #888; padding: 12px; text-align: center;">No bookmarks yet.</div>';
      return;
    }

    bookmarks.forEach(bm => {
      const item = DOMUtils.create('div', 'lm-list-item');
      item.innerHTML = `
        <div class="lm-time-pill" data-time="${bm.timestamp}">${TimeUtils.formatSeconds(bm.timestamp)}</div>
        <div class="lm-item-content">${bm.label}</div>
        <div class="lm-item-actions">
          <button class="lm-icon-btn lm-delete-bm" data-time="${bm.timestamp}" title="Delete Bookmark">✕</button>
        </div>
      `;
      list.appendChild(item);
    });

    list.querySelectorAll('.lm-time-pill').forEach(btn => {
      btn.addEventListener('click', (e) => {
        TimeUtils.seekVideoTo(parseFloat(e.target.dataset.time));
      });
    });

    list.querySelectorAll('.lm-delete-bm').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        await StorageManager.deleteBookmark(this.videoId, parseFloat(e.target.dataset.time));
        this.loadBookmarks();
      });
    });
  },

  async addBookmark() {
    const input = document.getElementById('lm-bookmark-label');
    let label = input.value.trim();
    if (!label) label = "Bookmarked Moment";

    const timestamp = TimeUtils.getCurrentVideoTime();
    
    await StorageManager.saveBookmark(this.videoId, {
      timestamp: timestamp,
      label: label
    });
    
    input.value = '';
    this.loadBookmarks();
  }
};
