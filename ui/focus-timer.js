window.FocusTimer = {
  container: null,
  timeLeft: 25 * 60,
  isRunning: false,
  timerInterval: null,
  sessionCount: 0,
  isBreak: false,

  init(container) {
    this.container = container;
    this.render();
  },

  render() {
    this.container.innerHTML = `
      <div style="text-align: center;">
        <h3 id="lm-timer-status" style="margin: 0; color: #aaa; font-size: 1.2rem; font-weight: 500;">
          Focus Session <span id="lm-session-count">(0)</span>
        </h3>
        <div id="lm-timer-display" class="lm-timer-display">${this.formatTime(this.timeLeft)}</div>
        <div class="lm-timer-controls">
          <button id="lm-timer-start" class="lm-btn" style="width: 120px; font-size: 16px;">Start</button>
          <button id="lm-timer-reset" class="lm-btn lm-btn-secondary" style="width: 120px; font-size: 16px;">Reset</button>
        </div>
      </div>
    `;

    document.getElementById('lm-timer-start').addEventListener('click', () => this.toggleTimer());
    document.getElementById('lm-timer-reset').addEventListener('click', () => this.resetTimer());
  },

  formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  },

  updateDisplay() {
    const display = document.getElementById('lm-timer-display');
    if (display) {
      display.textContent = this.formatTime(this.timeLeft);
    }
  },

  toggleTimer() {
    const startBtn = document.getElementById('lm-timer-start');
    if (this.isRunning) {
      clearInterval(this.timerInterval);
      this.isRunning = false;
      startBtn.textContent = 'Resume';
    } else {
      this.isRunning = true;
      startBtn.textContent = 'Pause';
      this.timerInterval = setInterval(() => {
        this.timeLeft--;
        this.updateDisplay();
        if (this.timeLeft <= 0) {
          this.completeSession();
        }
      }, 1000);
    }
  },

  resetTimer() {
    if (this.isRunning) {
      clearInterval(this.timerInterval);
      this.isRunning = false;
    }
    this.isBreak = false;
    this.timeLeft = 25 * 60;
    this.updateDisplay();
    const startBtn = document.getElementById('lm-timer-start');
    startBtn.textContent = 'Start';
    document.getElementById('lm-timer-status').innerHTML = `Focus Session <span id="lm-session-count">(${this.sessionCount})</span>`;
  },

  completeSession() {
    clearInterval(this.timerInterval);
    this.isRunning = false;
    this.playSound();

    if (this.isBreak) {
      this.isBreak = false;
      this.timeLeft = 25 * 60;
      document.getElementById('lm-timer-status').innerHTML = `Focus Session <span id="lm-session-count">(${this.sessionCount})</span>`;
    } else {
      this.sessionCount++;
      this.isBreak = true;
      this.timeLeft = 5 * 60; // 5 min break
      document.getElementById('lm-timer-status').innerHTML = `Break Time <span id="lm-session-count">(${this.sessionCount})</span>`;
    }

    this.updateDisplay();
    const startBtn = document.getElementById('lm-timer-start');
    startBtn.textContent = 'Start';
  },

  playSound() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
      osc.start();
      setTimeout(() => osc.stop(), 300);
    } catch(e) {
      console.log("Audio not supported");
    }
  }
};
