window.StorageManager = {
  async get(key, defaultValue = null) {
    return new Promise((resolve) => {
      chrome.storage.local.get([key], (result) => {
        resolve(result[key] !== undefined ? result[key] : defaultValue);
      });
    });
  },

  async set(key, value) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [key]: value }, resolve);
    });
  },

  async getNotes(videoId) {
    const notes = await this.get('notes', {});
    return notes[videoId] || [];
  },

  async saveNote(videoId, note) {
    const notes = await this.get('notes', {});
    if (!notes[videoId]) notes[videoId] = [];
    
    // Update existing or add new
    const existingIndex = notes[videoId].findIndex(n => n.id === note.id);
    if (existingIndex >= 0) {
      notes[videoId][existingIndex] = note;
    } else {
      notes[videoId].push(note);
    }
    
    // Sort by timestamp
    notes[videoId].sort((a, b) => a.timestamp - b.timestamp);
    await this.set('notes', notes);
    return notes[videoId];
  },

  async deleteNote(videoId, noteId) {
    const notes = await this.get('notes', {});
    if (!notes[videoId]) return;
    notes[videoId] = notes[videoId].filter(n => n.id !== noteId);
    await this.set('notes', notes);
  },

  async getBookmarks(videoId) {
    const bookmarks = await this.get('bookmarks', {});
    return bookmarks[videoId] || [];
  },

  async saveBookmark(videoId, bookmark) {
    const bookmarks = await this.get('bookmarks', {});
    if (!bookmarks[videoId]) bookmarks[videoId] = [];
    
    // Avoid exact duplicates
    if (!bookmarks[videoId].some(b => b.timestamp === bookmark.timestamp)) {
      bookmarks[videoId].push(bookmark);
      bookmarks[videoId].sort((a, b) => a.timestamp - b.timestamp);
      await this.set('bookmarks', bookmarks);
      
      // Update global stats
      const stats = await this.get('stats', { bookmarksCreated: 0 });
      stats.bookmarksCreated++;
      await this.set('stats', stats);
    }
    return bookmarks[videoId];
  },

  async deleteBookmark(videoId, timestamp) {
    const bookmarks = await this.get('bookmarks', {});
    if (!bookmarks[videoId]) return;
    bookmarks[videoId] = bookmarks[videoId].filter(b => b.timestamp !== timestamp);
    await this.set('bookmarks', bookmarks);
  }
};
