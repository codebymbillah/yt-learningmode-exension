/**
 * YouTube Learning Mode - Single-file Content Script
 * All logic is self-contained here to avoid cross-script dependency issues.
 */
(function () {
  'use strict';

  // ─── STATE ───────────────────────────────────────────────────────────────────
  let isEnabled = false;
  let currentVideoId = null;

  // ─── UTILS ───────────────────────────────────────────────────────────────────

  function formatTime(seconds) {
    if (!seconds || isNaN(seconds)) return '00:00';
    const h = Math.floor(seconds / 3600);
    const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
    const s = String(Math.floor(seconds % 60)).padStart(2, '0');
    return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
  }

  function getVideoTime() {
    const v = document.querySelector('video');
    return v ? v.currentTime : 0;
  }

  function seekTo(seconds) {
    const v = document.querySelector('video');
    if (v) { v.currentTime = seconds; v.play().catch(() => {}); }
  }

  function getVideoId() {
    return new URLSearchParams(window.location.search).get('v');
  }

  // ─── STORAGE ─────────────────────────────────────────────────────────────────

  const Storage = {
    get: (key, def = null) => new Promise(res =>
      chrome.storage.local.get([key], r => res(r[key] !== undefined ? r[key] : def))
    ),
    set: (key, value) => new Promise(res =>
      chrome.storage.local.set({ [key]: value }, res)
    ),
  };

  // ─── DISTRACTION BLOCKER ─────────────────────────────────────────────────────

  const BLOCK_PATHS = ['/shorts', '/feed/trending', '/feed/explore', '/feed/subscriptions'];

  function shouldBlockPage() {
    const path = window.location.pathname;
    return BLOCK_PATHS.some(p => path === p || path.startsWith('/shorts'));
  }

  function blockPage() {
    if (document.getElementById('lm-block-screen')) return;
    document.body.style.overflow = 'hidden';
    const el = document.createElement('div');
    el.id = 'lm-block-screen';
    el.innerHTML = `
      <div style="
        position:fixed;top:0;left:0;width:100vw;height:100vh;
        background:#0f0f0f;display:flex;flex-direction:column;
        align-items:center;justify-content:center;z-index:2147483647;
        font-family:Inter,-apple-system,sans-serif;
      ">
        <div style="font-size:4rem;margin-bottom:1rem;">🎯</div>
        <h1 style="color:#FF0000;font-size:2.5rem;margin:0 0 1rem 0;">Stay Focused.</h1>
        <p style="color:#aaa;font-size:1.2rem;margin:0;">This page is blocked in Learning Mode.</p>
      </div>`;
    document.body.appendChild(el);
  }

  function unblockPage() {
    const el = document.getElementById('lm-block-screen');
    if (el) el.remove();
    document.body.style.overflow = '';
  }

  // ─── ELEMENT HIDER ───────────────────────────────────────────────────────────

  const HIDE_SELECTORS = [
    '#secondary',              // Right sidebar
    'ytd-comments#comments',   // Comments
    '.ytp-endscreen-content',  // End screen
    'ytd-reel-shelf-renderer', // Shorts shelf
    '#masthead-ad',            // Ad at top
    'ytd-promoted-video-renderer',
    'ytd-action-companion-ad-renderer',
  ];

  let hideObserver = null;

  function hideElements() {
    HIDE_SELECTORS.forEach(sel => {
      try {
        document.querySelectorAll(sel).forEach(el => {
          el.style.setProperty('display', 'none', 'important');
          el.setAttribute('data-lm-hidden', '1');
        });
      } catch (_) {}
    });
  }

  function showElements() {
    document.querySelectorAll('[data-lm-hidden="1"]').forEach(el => {
      el.removeAttribute('data-lm-hidden');
      el.style.removeProperty('display');
    });
  }

  function startHideObserver() {
    if (hideObserver) return;
    hideObserver = new MutationObserver(hideElements);
    hideObserver.observe(document.body, { childList: true, subtree: true });
    hideElements();
  }

  function stopHideObserver() {
    if (hideObserver) { hideObserver.disconnect(); hideObserver = null; }
    showElements();
  }

  // ─── WORKSPACE UI ────────────────────────────────────────────────────────────

  function getWorkspace() { return document.getElementById('lm-workspace'); }
  function getToggleBtn() { return document.getElementById('lm-toggle-btn'); }

  function removeWorkspace() {
    const ws = getWorkspace();
    if (ws) ws.remove();
    const btn = getToggleBtn();
    if (btn) btn.remove();
    document.body.classList.remove('lm-panel-open');
  }

  function injectWorkspace(videoId) {
    if (getWorkspace()) return; // already injected

    // ── Toggle Button (always visible on the right edge) ──
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'lm-toggle-btn';
    toggleBtn.innerHTML = '\uD83D\uDCDA LEARN';
    document.body.appendChild(toggleBtn);

    // ── Side Panel ──
    const ws = document.createElement('div');
    ws.id = 'lm-workspace';
    ws.innerHTML =
      '<div id="lm-panel-header">' +
        '<div id="lm-panel-title">\uD83D\uDCDA Learning Mode</div>' +
        '<button id="lm-panel-close" title="Close panel">\u2715</button>' +
      '</div>' +
      '<div class="lm-tabs">' +
        '<button class="lm-tab lm-active" data-panel="lm-notes">\uD83D\uDCDD Notes</button>' +
        '<button class="lm-tab" data-panel="lm-bookmarks">\uD83D\uDD16 Marks</button>' +
        '<button class="lm-tab" data-panel="lm-ai">\uD83E\uDD16 AI</button>' +
        '<button class="lm-tab" data-panel="lm-timer">\u23F1 Timer</button>' +
      '</div>' +
      '<div id="lm-panels">' +
        '<div id="lm-notes" class="lm-panel lm-active"></div>' +
        '<div id="lm-bookmarks" class="lm-panel"></div>' +
        '<div id="lm-ai" class="lm-panel"></div>' +
        '<div id="lm-timer" class="lm-panel"></div>' +
      '</div>';

    document.body.appendChild(ws);
    document.body.classList.add('lm-panel-open');

    // Tab switching
    ws.querySelectorAll('.lm-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        ws.querySelectorAll('.lm-tab').forEach(t => t.classList.remove('lm-active'));
        ws.querySelectorAll('.lm-panel').forEach(p => p.classList.remove('lm-active'));
        tab.classList.add('lm-active');
        const panel = document.getElementById(tab.dataset.panel);
        if (panel) panel.classList.add('lm-active');
      });
    });

    // Toggle open/close
    let panelOpen = true;
    function togglePanel() {
      panelOpen = !panelOpen;
      if (panelOpen) {
        ws.classList.remove('lm-hidden');
        document.body.classList.add('lm-panel-open');
        toggleBtn.innerHTML = '\uD83D\uDCDA LEARN';
      } else {
        ws.classList.add('lm-hidden');
        document.body.classList.remove('lm-panel-open');
        toggleBtn.innerHTML = '\uD83D\uDCDA OPEN';
      }
    }

    toggleBtn.addEventListener('click', togglePanel);
    ws.querySelector('#lm-panel-close').addEventListener('click', togglePanel);

    // Init panels
    initNotesPanel(videoId, document.getElementById('lm-notes'));
    initBookmarksPanel(videoId, document.getElementById('lm-bookmarks'));
    initAiPanel(videoId, document.getElementById('lm-ai'));
    initTimerPanel(document.getElementById('lm-timer'));
    console.log('[YT Learning Mode] Side panel injected!');
  }

  function tryInjectWorkspace(videoId, retries) {
    retries = retries === undefined ? 8 : retries;
    if (getWorkspace()) return;
    injectWorkspace(videoId);
    if (!getWorkspace() && retries > 0) {
      setTimeout(() => tryInjectWorkspace(videoId, retries - 1), 800);
    }
  }

  // ─── NOTES PANEL ─────────────────────────────────────────────────────────────

  function initNotesPanel(videoId, container) {
    const render = async () => {
      const notes = await Storage.get(`notes_${videoId}`, []);
      container.innerHTML = `
        <div class="lm-row">
          <textarea id="lm-note-input" class="lm-textarea" placeholder="Write a note while watching..."></textarea>
        </div>
        <div class="lm-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <button id="lm-save-note" class="lm-btn">Save Note</button>
            <span class="lm-hint" style="margin-left:4px;font-size:10px;color:#aaa;">Auto TS</span>
          </div>
          ${notes.length > 0 ? '<button id="lm-export-notes" class="lm-btn lm-btn-sec" style="background:#2e7d32;color:#fff;padding:6px 10px;font-size:12px;">💾 Export .md</button>' : ''}
        </div>
        <div id="lm-notes-list" class="lm-list" style="margin-top:12px;">
          ${notes.length === 0
            ? '<div class="lm-empty">No notes yet for this video.</div>'
            : notes.map(n => `
              <div class="lm-item">
                <span class="lm-time" data-t="${n.ts}">${formatTime(n.ts)}</span>
                <span class="lm-text">${n.text}</span>
                <button class="lm-del-note lm-icon-btn" data-id="${n.id}">✕</button>
              </div>`).join('')
          }
        </div>`;

      container.querySelector('#lm-save-note').addEventListener('click', async () => {
        const input = container.querySelector('#lm-note-input');
        const text = input.value.trim();
        if (!text) return;
        const notes2 = await Storage.get(`notes_${videoId}`, []);
        notes2.push({ id: Date.now().toString(), ts: getVideoTime(), text });
        notes2.sort((a, b) => a.ts - b.ts);
        await Storage.set(`notes_${videoId}`, notes2);
        input.value = '';
        render();
      });

      if (notes.length > 0) {
        container.querySelector('#lm-export-notes').addEventListener('click', () => {
          const metaTitle = 
            document.querySelector('h1.ytd-watch-metadata yt-formatted-string')?.textContent?.trim() ||
            document.title.replace(/ - YouTube$/, '').trim() || 'YouTube_Notes';
          
          let content = `# 📝 YouTube Learning Notes\n\n`;
          content += `**Video:** ${metaTitle}\n`;
          content += `**URL:** ${window.location.href}\n\n---\n\n`;

          notes.forEach(n => {
            content += `- **[${formatTime(n.ts)}]** ${n.text}\n`;
          });

          const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${metaTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_notes.md`;
          a.click();
          URL.revokeObjectURL(url);
        });
      }

      container.querySelectorAll('.lm-time').forEach(el =>
        el.addEventListener('click', () => seekTo(parseFloat(el.dataset.t))));

      container.querySelectorAll('.lm-del-note').forEach(el =>
        el.addEventListener('click', async () => {
          const notes2 = await Storage.get(`notes_${videoId}`, []);
          await Storage.set(`notes_${videoId}`, notes2.filter(n => n.id !== el.dataset.id));
          render();
        }));
    };
    render();
  }

  // ─── BOOKMARKS PANEL ─────────────────────────────────────────────────────────

  function initBookmarksPanel(videoId, container) {
    const render = async () => {
      const bms = await Storage.get(`bookmarks_${videoId}`, []);
      container.innerHTML = `
        <div class="lm-row">
          <input id="lm-bm-label" class="lm-input" placeholder="Bookmark label (optional)">
          <button id="lm-add-bm" class="lm-btn" style="white-space:nowrap">🔖 Bookmark Now</button>
        </div>
        <div id="lm-bm-list" class="lm-list">
          ${bms.length === 0
            ? '<div class="lm-empty">No bookmarks yet.</div>'
            : bms.map(b => `
              <div class="lm-item">
                <span class="lm-time" data-t="${b.ts}">${formatTime(b.ts)}</span>
                <span class="lm-text">${b.label}</span>
                <button class="lm-del-bm lm-icon-btn" data-t="${b.ts}">✕</button>
              </div>`).join('')
          }
        </div>`;

      container.querySelector('#lm-add-bm').addEventListener('click', async () => {
        const input = container.querySelector('#lm-bm-label');
        const label = input.value.trim() || 'Bookmarked Moment';
        const ts = getVideoTime();
        const bms2 = await Storage.get(`bookmarks_${videoId}`, []);
        if (!bms2.some(b => b.ts === ts)) {
          bms2.push({ ts, label });
          bms2.sort((a, b) => a.ts - b.ts);
          await Storage.set(`bookmarks_${videoId}`, bms2);
        }
        input.value = '';
        render();
      });

      container.querySelectorAll('.lm-time').forEach(el =>
        el.addEventListener('click', () => seekTo(parseFloat(el.dataset.t))));

      container.querySelectorAll('.lm-del-bm').forEach(el =>
        el.addEventListener('click', async () => {
          const ts = parseFloat(el.dataset.t);
          const bms2 = await Storage.get(`bookmarks_${videoId}`, []);
          await Storage.set(`bookmarks_${videoId}`, bms2.filter(b => b.ts !== ts));
          render();
        }));
    };
    render();
  }

  // ─── AI PANEL ────────────────────────────────────────────────────────────────

  function initAiPanel(videoId, container) {
    const LANGS = ['Bengali','English','Hindi','Arabic','Spanish','French','German','Japanese','Chinese','Portuguese'];
    const LANG_LABELS = ['\uD83C\uDDE7\uD83C\uDDE9 \u09AC\u09BE\u0982\u09B2\u09BE','\uD83C\uDDEC\uD83C\uDDE7 English','\uD83C\uDDEE\uD83C\uDDF3 \u0939\u093F\u0902\u0926\u0940','\uD83C\uDDF8\uD83C\uDDE6 \u0627\u0644\u0639\u0631\u0628\u064A\u0629','\uD83C\uDDEA\uD83C\uDDF8 Espa\u00F1ol','\uD83C\uDDEB\uD83C\uDDF7 Fran\u00E7ais','\uD83C\uDDE9\uD83C\uDDEA Deutsch','\uD83C\uDDEF\uD83C\uDDF5 \u65E5\u672C\u8A9E','\uD83C\uDDE8\uD83C\uDDF3 \u4E2D\u6587','\uD83C\uDDF5\uD83C\uDDF9 Portugu\u00EAs'];
    const langOpts = LANGS.map((l,i) => '<option value="' + l + '" ' + (i===0?'selected':'') + '>' + LANG_LABELS[i] + '</option>').join('');

    container.innerHTML =
      '<div style="margin-bottom:14px">' +
        '<label style="display:block;color:#aaa;font-size:11px;letter-spacing:.5px;margin-bottom:6px;font-weight:600">OUTPUT LANGUAGE</label>' +
        '<select id="lm-ai-lang" style="width:100%;padding:10px 12px;background:#0f0f0f;border:1px solid #333;color:#fff;border-radius:8px;font-size:14px;cursor:pointer">' + langOpts + '</select>' +
      '</div>' +
      '<div class="lm-row" style="flex-wrap:wrap;gap:8px">' +
        '<button id="lm-ai-sum" class="lm-btn" style="flex:1">\uD83D\uDCC4 Summarize</button>' +
        '<button id="lm-ai-kp" class="lm-btn lm-btn-sec" style="flex:1">\uD83D\uDD11 Key Points</button>' +
      '</div>' +
      '<div class="lm-row" style="flex-wrap:wrap;gap:8px;margin-top:8px">' +
        '<button id="lm-ai-quiz" class="lm-btn lm-btn-sec" style="flex:1">\u2753 Quiz Me</button>' +
        '<button id="lm-ai-mentor" class="lm-btn lm-btn-sec" style="flex:1;background:#8a2be2;color:#fff">\uD83E\uDD16 Next Step</button>' +
      '</div>' +
      '<div id="lm-transcript-status" style="font-size:12px;color:#555;margin-top:8px;min-height:18px"></div>' +
      '<div id="lm-ai-out" class="lm-ai-out" style="display:none"></div>' +
      '<div id="lm-mentor-card" style="display:none;margin-top:12px;padding:14px;background:#111;border:1px solid #8a2be2;border-radius:8px;"></div>';

    const out = container.querySelector('#lm-ai-out');
    const txStatus = container.querySelector('#lm-transcript-status');

    // ── Extract YouTube Caption URL from page data ──────────────────────────────
    // YouTube embeds all player data in window.ytInitialPlayerResponse on page load.
    // The captions trackList contains a baseUrl we can fetch to get the full transcript.
    function getCaptionUrl() {
      try {
        const playerResponse = window.ytInitialPlayerResponse;
        if (!playerResponse) return null;
        const tracks = playerResponse?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
        if (!tracks || tracks.length === 0) return null;
        // Prefer English auto-generated, then first available
        const engTrack = tracks.find(t => t.languageCode === 'en' && t.kind === 'asr')
          || tracks.find(t => t.languageCode === 'en')
          || tracks[0];
        return engTrack?.baseUrl || null;
      } catch (e) {
        return null;
      }
    }

    // ── Fetch transcript via background worker ──────────────────────────────────
    async function fetchTranscript() {
      const captionUrl = getCaptionUrl();
      if (!captionUrl) return null;

      txStatus.textContent = '\uD83D\uDCDD Full transcript found! Fetching...';
      const res = await new Promise(resolve =>
        chrome.runtime.sendMessage({ action: 'FETCH_TRANSCRIPT', captionUrl }, resolve)
      );

      if (res && res.ok && res.transcript) {
        // Limit to ~6000 chars to stay within token budget
        const truncated = res.transcript.slice(0, 6000);
        txStatus.textContent = '\u2705 Transcript loaded (' + Math.round(res.transcript.length / 1000) + 'K chars). Analyzing...';
        return truncated;
      }
      return null;
    }

    // ── Basic video metadata fallback ───────────────────────────────────────────
    function getMetadata() {
      const title =
        document.querySelector('h1.ytd-watch-metadata yt-formatted-string')?.textContent?.trim() ||
        document.querySelector('#above-the-fold #title yt-formatted-string')?.textContent?.trim() ||
        document.title.replace(/ - YouTube$/, '').trim() || 'Unknown';
      const desc =
        document.querySelector('#description-inline-expander yt-attributed-string')?.textContent?.trim()?.slice(0, 800) ||
        document.querySelector('ytd-text-inline-expander yt-attributed-string')?.textContent?.trim()?.slice(0, 800) || '';
      const channel =
        document.querySelector('ytd-channel-name yt-formatted-string a')?.textContent?.trim() || '';
      const duration = document.querySelector('.ytp-time-duration')?.textContent?.trim() || '';
      const chapters = [...document.querySelectorAll('ytd-macro-markers-list-item-renderer #details')]
        .map((el, i) => (i + 1) + '. ' + el.textContent?.trim()).slice(0, 20).join('\n');
      return { title, desc, channel, duration, chapters };
    }

    // ── Main AI runner ──────────────────────────────────────────────────────────
    async function run(type) {
      out.style.display = 'block';
      out.innerHTML = '<div style="color:#888;padding:8px 0">\u23F3 \u09AC\u09BF\u09B6\u09CD\u09B2\u09C7\u09B7\u09A3 \u09B6\u09C1\u09B0\u09C1 \u09B9\u099A\u09CD\u099B\u09C7...</div>';
      txStatus.textContent = '';

      try {
        const apiKey = await Storage.get('groqApiKey', '');
        if (!apiKey) {
          out.innerHTML = '<span style="color:#FF0000">\u26A0 Groq API Key \u09B8\u09C7\u099F \u09A8\u09C7\u0987\u0964 Extension popup \u098F\u09B0 Settings \u098F \u09AF\u09BE\u09A8\u0964</span>';
          return;
        }

        const lang = container.querySelector('#lm-ai-lang').value;
        const meta = getMetadata();

        // Try to get full transcript first
        txStatus.textContent = '\uD83D\uDD0E Checking for transcript/captions...';
        const transcript = await fetchTranscript();

        let contextBlock = '';
        if (transcript) {
          contextBlock = 'Video Title: "' + meta.title + '"\n' +
            'Channel: ' + (meta.channel || 'N/A') + '\n' +
            'Duration: ' + (meta.duration || 'N/A') + '\n' +
            (meta.chapters ? 'Chapters:\n' + meta.chapters + '\n\n' : '') +
            'FULL VIDEO TRANSCRIPT (auto-generated captions):\n' + transcript;
        } else {
          // Fallback to metadata only
          txStatus.textContent = '\u26A0\uFE0F No captions available. Using metadata only.';
          contextBlock = 'Video Title: "' + meta.title + '"\n' +
            'Channel: ' + (meta.channel || 'N/A') + '\n' +
            'Duration: ' + (meta.duration || 'N/A') + '\n' +
            'Description: ' + (meta.desc || 'N/A') + '\n' +
            (meta.chapters ? 'Chapters:\n' + meta.chapters : '');
        }

        let prompt = '';
        const transcriptNote = transcript
          ? 'The full video transcript is provided below — use it for accurate, content-specific responses.'
          : 'No transcript available — use the title, description and your broad knowledge of this topic.';

        // Language-specific writing instruction
        // For Bengali: emphasize natural, conversational tone — NOT literal translation
        const langInstruction = lang === 'Bengali'
          ? 'IMPORTANT: Write in natural, conversational Bengali (বাংলা) like a native speaker explaining to a friend. Do NOT translate word-for-word. Use simple everyday Bengali words and sentence flow. HOWEVER — keep ALL proper nouns, software names, technical terms, and brand names in English as-is (e.g. Illustrator, JavaScript, Photoshop, API, React, etc.). These are widely recognized in their English form and should NOT be translated or transliterated into Bengali. Think in Bengali, write in Bengali, but leave technical English nouns untouched.'
          : 'Write naturally in ' + lang + ' as a native speaker would. Keep technical terms, software names and proper nouns in English as-is.';

        if (type === 'summary') {
          prompt = 'তুমি একজন বিশেষজ্ঞ শিক্ষার্থী সহকারী। ' + transcriptNote +
            '\n\n' + langInstruction +
            '\n\nএই YouTube ভিডিওটি নিয়ে একটি বিস্তারিত সারসংক্ষেপ লেখো। নিচের বিভাগে ভাগ করো:\n' +
            '🎯 মূল বিষয়\n' +
            '📚 কী শিখবেন\n' +
            '🔑 গুরুত্বপূর্ণ ধারণাগুলো\n' +
            '👤 কাদের জন্য\n' +
            '⭐ শিক্ষামূলক মান (৫-এ কত, এবং কেন)\n\n' + contextBlock;
        } else if (type === 'keypoints') {
          prompt = 'তুমি একজন বিশেষজ্ঞ শিক্ষার্থী সহকারী। ' + transcriptNote +
            '\n\n' + langInstruction +
            '\n\nএই ভিডিও থেকে সবচেয়ে গুরুত্বপূর্ণ ৮টি শেখার পয়েন্ট বের করো। প্রতিটি পয়েন্ট একটি পূর্ণ বাক্যে লেখো — শুধু নাম নয়, ধারণাটি বুঝিয়ে দাও। নম্বর দিয়ে তালিকা করো।\n\n' + contextBlock;
        } else if (type === 'quiz') {
          prompt = 'তুমি একজন বিশেষজ্ঞ শিক্ষক। ' + transcriptNote +
            '\n\n' + langInstruction +
            '\n\nএই ভিডিওর বিষয়বস্তুর উপর ৫টি বহু-নির্বাচনী প্রশ্ন তৈরি করো (MCQ)। প্রতিটি প্রশ্নে ৪টি অপশন (A-D) থাকবে এবং সঠিক উত্তর ✓ দিয়ে চিহ্নিত করো। প্রশ্নগুলো ভিডিওর নির্দিষ্ট বিষয়বস্তু থেকে হওয়া উচিত।\n\n' + contextBlock;
        } else {
          prompt = 'তুমি একজন দারুণ সাপোর্টিভ এবং আন্তরিক এআই মেন্টর (AI Mentor)। ' + transcriptNote +
            '\n\n' + langInstruction +
            '\n\nতোমার কাজ হলো শিক্ষার্থীকে একদম সহজ, সাবলীল ভাষায় একজন অভিজ্ঞ বড় ভাই বা বন্ধুর মতো গাইড করা। ভিডিওর বিষয়বস্তু দেখে পরবর্তী শেখার জন্য ২ থেকে ৩টি ভিন্ন আকর্ষণীয় অপশন বা পথ সাজেস্ট করো (যেমন: ১. ডিপ ডাইভ, ২. রিলেটেড কনসেপ্ট, ৩. প্রজেক্ট ইমপ্লিমেন্টেশন)। প্রতিটি অপশন কেন ভালো হবে, তা সংক্ষেপে বুঝিয়ে বলো।\n\n' +
            'At the very end of your response, output exactly 2 or 3 options for the student to click on, strictly formatted as:\n' +
            'OPTION_1: [Topic Name | English Search Query]\n' +
            'OPTION_2: [Topic Name | English Search Query]\n' +
            'OPTION_3: [Topic Name | English Search Query]\n' +
            'Do not add any brackets or punctuation inside the Option output.\n\n' + contextBlock;
        }

        const response = await new Promise(resolve =>
          chrome.runtime.sendMessage({ action: 'GROQ_API_CALL', apiKey, prompt }, resolve)
        );

        if (!response || !response.ok) {
          out.innerHTML = '<span style="color:#FF0000">Error: ' + (response && response.error ? response.error : 'No response') + '</span>';
          return;
        }

        if (type === 'mentor') {
          const options = [];
          const lines = response.text.split('\n');
          
          lines.forEach(line => {
            const match = line.match(/OPTION_\d+:\s*\[?([^\]\n]+)\]?/i);
            if (match) {
              const parts = match[1].split('|');
              const topic = parts[0] ? parts[0].trim().replace(/^\[|\]$/g, '') : '';
              const query = parts[1] ? parts[1].trim().replace(/^\[|\]$/g, '') : topic;
              if (topic) options.push({ topic, query });
            }
          });

          let cleanText = response.text.replace(/OPTION_\d+:.*$/gm, '').trim();

          const mentorCard = container.querySelector('#lm-mentor-card');
          mentorCard.style.display = 'block';

          let optionsHtml = '';
          if (options.length > 0) {
            optionsHtml = '<div style="margin-top:14px;display:flex;flex-direction:column;gap:10px;">' +
              options.map((opt) => `
                <button class="lm-mentor-opt-btn lm-btn" data-query="${opt.query}" style="width:100%;background:#8a2be2;color:#fff;font-weight:bold;padding:12px;white-space:normal;line-height:1.4;text-align:center;word-wrap:break-word;">
                  🚀 ${opt.topic}
                </button>
              `).join('') + 
            '</div>';
          } else {
            optionsHtml = `<button id="lm-mentor-search" class="lm-btn" style="width:100%;background:#8a2be2;color:#fff;font-weight:bold;padding:11px 14px;white-space:normal;line-height:1.4;text-align:center;word-wrap:break-word;">🔍 Find next step on YouTube</button>`;
          }

          mentorCard.innerHTML = `
            <div style="font-size:12px;color:#8a2be2;font-weight:700;margin-bottom:6px;">🤖 AI MENTOR GUIDANCE</div>
            <div style="color:#ddd;margin-bottom:12px;font-size:13px;line-height:1.5;">${cleanText.replace(/\n/g, '<br>')}</div>
            <div style="font-size:12px;color:#aaa;margin-top:15px;font-weight:bold;border-top:1px solid #333;padding-top:10px;text-align:center;">তুমি পরবর্তী কোন পথে যেতে চাও?</div>
            ${optionsHtml}
          `;

          if (options.length > 0) {
            mentorCard.querySelectorAll('.lm-mentor-opt-btn').forEach(btn => {
              btn.addEventListener('click', () => {
                const q = btn.getAttribute('data-query');
                window.location.href = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
              });
            });
          } else {
            const fallbackBtn = mentorCard.querySelector('#lm-mentor-search');
            if (fallbackBtn) {
              fallbackBtn.addEventListener('click', () => {
                window.location.href = `https://www.youtube.com/results?search_query=${encodeURIComponent(meta.title)}`;
              });
            }
          }
          
          out.style.display = 'none';
        } else {
          const mentorCard = container.querySelector('#lm-mentor-card');
          if (mentorCard) mentorCard.style.display = 'none';
          
          // Convert markdown to clean HTML (no double-spacing)
          const lines = response.text.split('\n');
          const htmlParts = lines.map(line => {
            line = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
            if (/^###\s/.test(line)) return '<h4 style="color:#3ea6ff;margin:10px 0 3px;font-size:13px">' + line.replace(/^###\s+/, '') + '</h4>';
            if (/^##\s/.test(line)) return '<h3 style="color:#FF4444;margin:12px 0 4px;font-size:14px">' + line.replace(/^##\s+/, '') + '</h3>';
            if (/^#\s/.test(line)) return '<h2 style="color:#FF0000;margin:14px 0 5px;font-size:15px">' + line.replace(/^#\s+/, '') + '</h2>';
            if (/^\d+\.\s/.test(line)) return '<div style="margin:3px 0;padding-left:2px">' + line + '</div>';
            if (/^[•\-\*]\s/.test(line)) return '<div style="margin:3px 0;padding-left:8px">• ' + line.replace(/^[•\-\*]\s+/, '') + '</div>';
            if (line.trim() === '') return '';
            return line;
          });
          out.innerHTML = htmlParts.filter(l => l !== null).join('<br>');
        }
      } catch (e) {
        out.innerHTML = '<span style="color:#FF0000">Error: ' + e.message + '</span>';
      }
    }

    container.querySelector('#lm-ai-sum').addEventListener('click', () => run('summary'));
    container.querySelector('#lm-ai-kp').addEventListener('click', () => run('keypoints'));
    container.querySelector('#lm-ai-quiz').addEventListener('click', () => run('quiz'));
    container.querySelector('#lm-ai-mentor').addEventListener('click', () => run('mentor'));
  }

  // ─── FOCUS TIMER ─────────────────────────────────────────────────────────────

  function initTimerPanel(container) {
    let timeLeft = 25 * 60;
    let running = false;
    let interval = null;
    let isBreak = false;
    let sessions = 0;

    const render = () => {
      container.innerHTML = `
        <div style="text-align:center;padding:20px 0">
          <p id="lm-t-label" style="margin:0 0 8px;color:#aaa;font-size:1rem">
            ${isBreak ? '☕ Break Time' : '🎯 Focus Session'} #${sessions + 1}
          </p>
          <div id="lm-t-display" style="font-size:4rem;font-weight:700;letter-spacing:-2px;color:#fff;font-variant-numeric:tabular-nums">
            ${formatTime(timeLeft)}
          </div>
          <div class="lm-row" style="justify-content:center;margin-top:20px;gap:12px">
            <button id="lm-t-start" class="lm-btn" style="width:120px">
              ${running ? 'Pause' : 'Start'}
            </button>
            <button id="lm-t-reset" class="lm-btn lm-btn-sec" style="width:120px">Reset</button>
          </div>
        </div>`;

      container.querySelector('#lm-t-start').addEventListener('click', () => {
        if (running) {
          clearInterval(interval);
          running = false;
        } else {
          running = true;
          interval = setInterval(() => {
            timeLeft--;
            const disp = container.querySelector('#lm-t-display');
            if (disp) disp.textContent = formatTime(timeLeft);
            if (timeLeft <= 0) {
              clearInterval(interval);
              running = false;
              playBeep();
              if (isBreak) { isBreak = false; timeLeft = 25 * 60; }
              else { sessions++; isBreak = true; timeLeft = 5 * 60; }
              render();
            }
          }, 1000);
        }
        container.querySelector('#lm-t-start').textContent = running ? 'Pause' : 'Resume';
      });

      container.querySelector('#lm-t-reset').addEventListener('click', () => {
        clearInterval(interval); running = false; isBreak = false; timeLeft = 25 * 60; render();
      });
    };
    render();
  }

  function playBeep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g); g.connect(ctx.destination);
      osc.frequency.value = 880; g.gain.value = 0.1;
      osc.start(); setTimeout(() => osc.stop(), 400);
    } catch (_) {}
  }

  // ─── MAIN CONTROLLER ─────────────────────────────────────────────────────────

  function enable() {
    isEnabled = true;
    if (shouldBlockPage()) {
      blockPage();
      stopHideObserver();
    } else {
      unblockPage();
      const videoId = getVideoId();
      if (window.location.pathname === '/watch' && videoId) {
        startHideObserver();
        if (videoId !== currentVideoId) {
          currentVideoId = videoId;
          removeWorkspace();
        }
        tryInjectWorkspace(videoId);
      } else {
        stopHideObserver();
        removeWorkspace();
        currentVideoId = null;
      }
    }
  }

  function disable() {
    isEnabled = false;
    unblockPage();
    stopHideObserver();
    removeWorkspace();
    currentVideoId = null;
  }

  function onNavigate() {
    if (!isEnabled) return;
    unblockPage();
    if (shouldBlockPage()) {
      blockPage();
      stopHideObserver();
      removeWorkspace();
      currentVideoId = null;
      return;
    }
    const videoId = getVideoId();
    if (window.location.pathname === '/watch' && videoId) {
      startHideObserver();
      if (videoId !== currentVideoId) {
        currentVideoId = videoId;
        removeWorkspace();
      }
      tryInjectWorkspace(videoId);
    } else {
      stopHideObserver();
      removeWorkspace();
      currentVideoId = null;
    }
  }

  // Boot: load stored state
  Storage.get('learningModeEnabled', false).then(val => {
    if (val) enable();
  });

  // Listen for toggle from popup
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action === 'TOGGLE_LEARNING_MODE') {
      msg.enabled ? enable() : disable();
      sendResponse({ ok: true });
    }
    return true;
  });

  // YouTube SPA navigation events
  document.addEventListener('yt-navigate-finish', onNavigate);
  document.addEventListener('yt-page-data-updated', onNavigate);

})();
