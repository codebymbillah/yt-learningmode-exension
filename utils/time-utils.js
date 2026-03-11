window.TimeUtils = {
  formatSeconds(seconds) {
    if (!seconds || isNaN(seconds)) return "00:00";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    
    if (h > 0) {
      return `${h}:${m}:${s}`;
    }
    return `${m}:${s}`;
  },

  parseTimeToSeconds(timeStr) {
    if (!timeStr) return 0;
    const parts = timeStr.split(':').reverse();
    let seconds = 0;
    for (let i = 0; i < parts.length; i++) {
      seconds += parseInt(parts[i], 10) * Math.pow(60, i);
    }
    return Math.floor(seconds);
  },
  
  getCurrentVideoTime() {
    const video = document.querySelector('video');
    if (video) {
      return video.currentTime;
    }
    return 0;
  },

  seekVideoTo(seconds) {
    const video = document.querySelector('video');
    if (video) {
      video.currentTime = seconds;
      video.play().catch(e => console.error("Playback failed", e));
    }
  }
};
