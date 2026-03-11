window.NotesPanel = {
  container: null,
  videoId: null,
  
  async init(videoId, container) {
    this.videoId = videoId;
    this.container = container;
    this.render();
    await this.loadNotes();
  },

  render() {
    this.container.innerHTML = `
      <div style="margin-bottom: 16px;">
        <textarea id="lm-new-note" class="lm-textarea" placeholder="Take a note while watching..."></textarea>
        <div class="lm-flex-row">
          <button id="lm-save-note-btn" class="lm-btn">Save Note</button>
          <span style="color: #888; font-size: 13px;">Timestamp attached automatically</span>
        </div>
      </div>
      <div id="lm-notes-list" class="lm-list"></div>
    `;

    document.getElementById('lm-save-note-btn').addEventListener('click', () => this.saveNote());
  },

  async loadNotes() {
    const notes = await StorageManager.getNotes(this.videoId);
    this.renderNotesList(notes);
  },

  renderNotesList(notes) {
    const list = document.getElementById('lm-notes-list');
    list.innerHTML = '';
    
    if (notes.length === 0) {
      list.innerHTML = '<div style="color: #888; padding: 12px; text-align: center;">No notes yet for this video.</div>';
      return;
    }

    notes.forEach(note => {
      const item = DOMUtils.create('div', 'lm-list-item');
      item.innerHTML = `
        <div class="lm-time-pill" data-time="${note.timestamp}">${TimeUtils.formatSeconds(note.timestamp)}</div>
        <div class="lm-item-content">${note.text}</div>
        <div class="lm-item-actions">
          <button class="lm-icon-btn lm-delete-note" data-id="${note.id}" title="Delete Note">✕</button>
        </div>
      `;
      list.appendChild(item);
    });

    list.querySelectorAll('.lm-time-pill').forEach(btn => {
      btn.addEventListener('click', (e) => {
        TimeUtils.seekVideoTo(parseFloat(e.target.dataset.time));
      });
    });

    list.querySelectorAll('.lm-delete-note').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        await StorageManager.deleteNote(this.videoId, e.target.dataset.id);
        this.loadNotes();
      });
    });
  },

  async saveNote() {
    const input = document.getElementById('lm-new-note');
    const text = input.value.trim();
    if (!text) return;

    const timestamp = TimeUtils.getCurrentVideoTime();
    const note = {
      id: Date.now().toString(),
      timestamp: timestamp,
      text: text
    };

    await StorageManager.saveNote(this.videoId, note);
    input.value = '';
    this.loadNotes();
  }
};
