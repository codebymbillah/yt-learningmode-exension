document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('mode-toggle');
  const status = document.getElementById('mode-status');
  
  chrome.storage.local.get(['learningModeEnabled', 'stats'], (result) => {
    const isEnabled = result.learningModeEnabled || false;
    toggle.checked = isEnabled;
    status.textContent = isEnabled ? 'Enabled' : 'Disabled';
    status.style.color = isEnabled ? '#FF0000' : '#aaa';

    if (result.stats) {
      document.getElementById('stat-videos').textContent = result.stats.videosCompleted || 0;
      document.getElementById('stat-bookmarks').textContent = result.stats.bookmarksCreated || 0;
      
      const today = new Date().toISOString().split('T')[0];
      const timeToday = (result.stats.dailyWatchTime && result.stats.dailyWatchTime[today]) || 0;
      document.getElementById('stat-time').textContent = timeToday + 'm';
    }
  });

  toggle.addEventListener('change', (e) => {
    const isEnabled = e.target.checked;
    chrome.storage.local.set({ learningModeEnabled: isEnabled });
    status.textContent = isEnabled ? 'Enabled' : 'Disabled';
    status.style.color = isEnabled ? '#FF0000' : '#aaa';
  });

  document.getElementById('options-btn').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
});
