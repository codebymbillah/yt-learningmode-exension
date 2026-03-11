/**
 * Background Service Worker
 * - Proxies Groq API calls (content scripts get CORS blocked)
 * - Fetches YouTube transcripts (XML captions from YouTube's CDN)
 */

// Init default state
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['learningModeEnabled'], (result) => {
    if (result.learningModeEnabled === undefined) {
      chrome.storage.local.set({ learningModeEnabled: false });
    }
  });
});

// Forward Learning Mode toggle to all YouTube tabs
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.learningModeEnabled !== undefined) {
    const isEnabled = changes.learningModeEnabled.newValue;
    chrome.tabs.query({ url: '*://*.youtube.com/*' }, (tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          action: 'TOGGLE_LEARNING_MODE',
          enabled: isEnabled
        }).catch(() => {});
      });
    });
  }
});

// Message handler
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {

  // ── 1. FETCH YOUTUBE TRANSCRIPT ──────────────────────────────────────────────
  // Content script finds the caption URL from ytInitialPlayerResponse and sends it here.
  // We fetch it from background because YouTube's caption CDN may block content-script fetches.
  if (msg.action === 'FETCH_TRANSCRIPT') {
    const { captionUrl } = msg;

    // YouTube returns XML, add &fmt=json3 for cleaner JSON format
    const jsonUrl = captionUrl + '&fmt=json3';

    fetch(jsonUrl)
      .then(res => {
        if (!res.ok) throw new Error('Caption fetch failed: ' + res.status);
        return res.json();
      })
      .then(data => {
        // Parse the JSON3 caption format into plain text
        // Structure: { events: [{ segs: [{ utf8: "text" }] }] }
        const text = (data.events || [])
          .filter(e => e.segs)
          .map(e => e.segs.map(s => (s.utf8 || '')).join(''))
          .join(' ')
          .replace(/\n/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        sendResponse({ ok: true, transcript: text });
      })
      .catch(err => sendResponse({ ok: false, error: err.message }));

    return true; // async
  }

  // ── 2. GROQ API CALL ─────────────────────────────────────────────────────────
  if (msg.action === 'GROQ_API_CALL') {
    const { apiKey, prompt } = msg;

    fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 2048,    // Enough for full Bengali summaries
        temperature: 0.6
      })
    })
      .then(res => {
        if (!res.ok) return res.text().then(t => { throw new Error(`${res.status}: ${t}`); });
        return res.json();
      })
      .then(data => sendResponse({ ok: true, text: data.choices[0].message.content }))
      .catch(err => sendResponse({ ok: false, error: err.message }));

    return true; // async
  }
});
