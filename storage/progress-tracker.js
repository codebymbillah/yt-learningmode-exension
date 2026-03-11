window.ProgressTracker = {
  currentVideoId: null,
  trackingInterval: null,

  startTracking(videoId) {
    this.stopTracking();
    this.currentVideoId = videoId;
    
    this.trackingInterval = setInterval(() => {
      this.updateWatchTime();
    }, 60000); // Add 1 min watched every 60s
  },

  stopTracking() {
    if (this.trackingInterval) {
      clearInterval(this.trackingInterval);
      this.trackingInterval = null;
    }
    this.currentVideoId = null;
  },

  async updateWatchTime() {
    if (!this.currentVideoId) return;
    
    const today = new Date().toISOString().split('T')[0];
    const stats = await StorageManager.get('stats', { 
      dailyWatchTime: {}, 
      videosCompleted: 0,
      bookmarksCreated: 0 
    });
    
    if (!stats.dailyWatchTime[today]) {
      stats.dailyWatchTime[today] = 0;
    }
    
    stats.dailyWatchTime[today] += 1;
    await StorageManager.set('stats', stats);
  },

  async markVideoCompleted(videoId) {
    const completedVideos = await StorageManager.get('completedVideos', []);
    if (!completedVideos.includes(videoId)) {
      completedVideos.push(videoId);
      await StorageManager.set('completedVideos', completedVideos);
      
      const stats = await StorageManager.get('stats', { videosCompleted: 0, bookmarksCreated: 0, dailyWatchTime: {} });
      stats.videosCompleted = (stats.videosCompleted || 0) + 1;
      await StorageManager.set('stats', stats);
    }
  }
};
