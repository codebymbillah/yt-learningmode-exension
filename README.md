# 📚 YouTube Learning Mode — Chrome Extension

> YouTube কে একটি distraction-free শিক্ষার প্ল্যাটফর্মে রূপান্তর করুন।

![Chrome Extension](https://img.shields.io/badge/Chrome%20Extension-MV3-red?style=flat-square&logo=googlechrome)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)
![Version](https://img.shields.io/badge/Version-1.0.0-green?style=flat-square)

---

## ✨ Features

| Feature | বিবরণ |
|---|---|
| 🚫 **Distraction Blocker** | YouTube Home, Shorts, Trending ব্লক করে |
| 🙈 **Element Hider** | Sidebar, Comments, Ads লুকিয়ে ফেলে |
| 📝 **Notes** | ভিডিও দেখতে দেখতে timestamped notes রাখুন |
| 🔖 **Bookmarks** | যেকোনো মুহূর্ত bookmark করুন, click করলে সেখানে চলে যাবে |
| 🤖 **AI Assistant** | Groq AI দিয়ে পুরো ভিডিও summarize করুন (ভিডিও না দেখেই) |
| 🌐 **Multi-language** | বাংলা সহ ১০টি ভাষায় summary পান |
| ❓ **Quiz** | ভিডিওর উপর AI-generated MCQ quiz |
| ⏱ **Focus Timer** | Pomodoro timer (25 min focus + 5 min break) |
| 📊 **Progress Tracker** | Daily watch time ও completion tracking |

---

## 🚀 Installation

### Chrome এ Load করার পদ্ধতি

1. এই repository clone করুন:
   ```bash
   git clone https://github.com/codebymbillah/yt-learningmode-exension.git
   ```

2. Chrome এ যান: `chrome://extensions`

3. উপরে-ডানে **Developer mode** চালু করুন

4. **"Load unpacked"** ক্লিক করুন

5. `youtube-learning-mode` ফোল্ডারটি select করুন

6. Extension install হয়ে যাবে! ✅

---

## ⚙️ Setup (AI Features)

AI features ব্যবহার করতে **Groq API Key** প্রয়োজন (বিনামূল্যে):

1. [console.groq.com](https://console.groq.com) এ account করুন
2. API Key তৈরি করুন
3. Chrome এ Extension icon এ right-click → **Options**
4. API Key পেস্ট করুন → Save

---

## 🖥️ কীভাবে ব্যবহার করবেন

1. YouTube এ যান
2. Extension icon ক্লিক করুন → **Learning Mode ON** করুন
3. যেকোনো ভিডিও খুলুন
4. Screen এর ডান পাশে **📚 LEARN** বাটন দেখবেন → ক্লিক করুন
5. Side panel খুলবে — Notes, Bookmarks, AI, Timer সবকিছু সেখানে

### AI Summary (ট্রান্সক্রিপ্ট-ভিত্তিক)

- **AI Assistant** tab এ যান
- Language select করুন (যেমন: 🇧🇩 বাংলা)
- **📄 Summarize** ক্লিক করুন
- Extension স্বয়ংক্রিয়ভাবে ভিডিওর full transcript download করে AI এ পাঠাবে
- পুরো ভিডিও না দেখেই সম্পূর্ণ summary পাবেন!

---

## 🏗️ Project Structure

```
youtube-learning-mode/
├── manifest.json              # Extension configuration (MV3)
├── background.js              # Service worker - Groq API proxy, transcript fetcher
├── content/
│   ├── content.js             # Main controller + all UI panels (single file)
│   ├── distraction-blocker.js # Blocks non-video pages
│   └── youtube-observer.js   # MutationObserver for element hiding
├── styles/
│   └── learning-mode.css      # Side panel & workspace styles
├── popup/
│   ├── popup.html             # Extension popup UI
│   ├── popup.js               # Toggle logic
│   └── popup.css              # Popup styles
├── options/
│   ├── options.html           # Settings page
│   └── options.js             # API key storage
├── storage/
│   ├── storage-manager.js     # Chrome storage wrapper
│   └── progress-tracker.js    # Watch time tracking
├── ui/                        # (Legacy separate panels - now merged in content.js)
├── utils/
│   ├── dom-utils.js           # DOM helper functions
│   └── time-utils.js          # Time formatting
└── assets/                    # Extension icons
```

---

## 🔧 Tech Stack

- **Chrome Extension Manifest V3**
- **Vanilla JavaScript** (no frameworks)
- **Groq API** — `llama-3.1-8b-instant` model (fast & cheap)
- **YouTube Transcript API** — `ytInitialPlayerResponse` captions extraction
- **Chrome Storage API** — notes, bookmarks persistence

---

## 🌐 Supported Languages

| Flag | Language |
|------|----------|
| 🇧🇩 | বাংলা (Bengali) |
| 🇬🇧 | English |
| 🇮🇳 | हिंदी (Hindi) |
| 🇸🇦 | العربية (Arabic) |
| 🇪🇸 | Español |
| 🇫🇷 | Français |
| 🇩🇪 | Deutsch |
| 🇯🇵 | 日本語 |
| 🇨🇳 | 中文 |
| 🇵🇹 | Português |

---

## 💡 How Transcript Summarization Works

```
YouTube Page loads
  → window.ytInitialPlayerResponse (embedded in page)
    → captions.playerCaptionsTracklistRenderer.captionTracks[0].baseUrl
      → Background service worker fetches XML/JSON3 captions
        → Parsed into plain text (~6000 chars)
          → Sent to Groq Llama 3.1 with language-specific prompt
            → Summary returned in selected language
```

> ✅ Works even without watching the video!  
> ⚠️ Requires the video to have auto-generated or manual captions (most English videos do).

---

## 📌 Notes

- API Key is stored **locally** in `chrome.storage.local` — never sent anywhere except Groq
- Extension only activates on `*.youtube.com` domains
- The side panel can be toggled open/closed without losing data

---

## 📄 License

MIT License — free to use, modify, and distribute.

---

Made with ❤️ for learners who take YouTube seriously.
