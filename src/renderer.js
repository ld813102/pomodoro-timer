const DURATIONS = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60
};

const MODE_LABELS = {
  focus: '专注时间',
  shortBreak: '短休息',
  longBreak: '长休息'
};

const CIRCUMFERENCE = 2 * Math.PI * 90;

let currentMode = 'focus';
let timeRemaining = DURATIONS.focus;
let totalTime = DURATIONS.focus;
let isRunning = false;
let timerInterval = null;
let pomodoroCount = 0;
let completedInSession = 0;

const app = document.getElementById('app');
const timerText = document.getElementById('timerText');
const modeLabel = document.getElementById('modeLabel');
const progressRing = document.getElementById('progressRing');
const playPauseBtn = document.getElementById('playPauseBtn');
const resetBtn = document.getElementById('resetBtn');
const skipBtn = document.getElementById('skipBtn');
const minimizeBtn = document.getElementById('minimizeBtn');
const closeBtn = document.getElementById('closeBtn');
const modeTabs = document.querySelectorAll('.mode-tab');
const pomodoroCountEl = document.getElementById('pomodoroCount');

progressRing.style.strokeDasharray = CIRCUMFERENCE;

function getStoredDate() {
  return localStorage.getItem('pomodoroDate');
}

function getStoredCount() {
  return parseInt(localStorage.getItem('pomodoroCount') || '0', 10);
}

function storeCount(count) {
  localStorage.setItem('pomodoroCount', count);
  localStorage.setItem('pomodoroDate', new Date().toDateString());
}

function checkAndResetDaily() {
  const today = new Date().toDateString();
  if (getStoredDate() !== today) {
    pomodoroCount = 0;
    completedInSession = 0;
    storeCount(0);
  } else {
    pomodoroCount = getStoredCount();
    completedInSession = pomodoroCount;
  }
  updatePomodoroDisplay();
}

function updatePomodoroDisplay() {
  pomodoroCountEl.textContent = pomodoroCount;
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function updateDisplay() {
  timerText.textContent = formatTime(timeRemaining);
  modeLabel.textContent = MODE_LABELS[currentMode];

  const progress = (totalTime - timeRemaining) / totalTime;
  const offset = CIRCUMFERENCE * (1 - progress);
  progressRing.style.strokeDashoffset = offset;
}

function setMode(mode, autoStart = false) {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  currentMode = mode;
  timeRemaining = DURATIONS[mode];
  totalTime = DURATIONS[mode];
  isRunning = false;

  app.classList.remove('focus', 'short-break', 'long-break');
  if (mode === 'shortBreak') {
    app.classList.add('short-break');
  } else if (mode === 'longBreak') {
    app.classList.add('long-break');
  }

  modeTabs.forEach(tab => {
    tab.classList.toggle('active', tab.dataset.mode === mode);
  });

  updateDisplay();
  updatePlayPauseButton();

  if (autoStart) {
    startTimer();
  }
}

function updatePlayPauseButton() {
  const playIcon = playPauseBtn.querySelector('.play-icon');
  const pauseIcon = playPauseBtn.querySelector('.pause-icon');

  if (isRunning) {
    playIcon.classList.add('hidden');
    pauseIcon.classList.remove('hidden');
    app.classList.add('running');
  } else {
    playIcon.classList.remove('hidden');
    pauseIcon.classList.add('hidden');
    app.classList.remove('running');
  }
}

function startTimer() {
  if (isRunning) return;
  isRunning = true;
  updatePlayPauseButton();

  timerInterval = setInterval(() => {
    timeRemaining--;
    updateDisplay();

    if (timeRemaining <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      isRunning = false;
      updatePlayPauseButton();
      onTimerComplete();
    }
  }, 1000);
}

function pauseTimer() {
  if (!isRunning) return;
  isRunning = false;
  clearInterval(timerInterval);
  timerInterval = null;
  updatePlayPauseButton();
}

function resetTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  isRunning = false;
  timeRemaining = DURATIONS[currentMode];
  totalTime = DURATIONS[currentMode];
  updateDisplay();
  updatePlayPauseButton();
}

function skipTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  isRunning = false;
  updatePlayPauseButton();
  onTimerComplete();
}

function onTimerComplete() {
  if (currentMode === 'focus') {
    pomodoroCount++;
    completedInSession++;
    storeCount(pomodoroCount);
    updatePomodoroDisplay();

    window.electronAPI.showNotification(
      '番茄完成！',
      `你完成了 ${pomodoroCount} 个番茄。继续休息一下吧！`
    );

    if (completedInSession % 4 === 0) {
      setMode('longBreak', true);
    } else {
      setMode('shortBreak', true);
    }
  } else {
    window.electronAPI.showNotification(
      '休息结束！',
      '准备开始下一个番茄了吗？'
    );
    setMode('focus', true);
  }
}

playPauseBtn.addEventListener('click', () => {
  if (isRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
});

resetBtn.addEventListener('click', resetTimer);
skipBtn.addEventListener('click', skipTimer);

minimizeBtn.addEventListener('click', () => {
  window.electronAPI.minimizeWindow();
});

closeBtn.addEventListener('click', () => {
  window.electronAPI.closeWindow();
});

modeTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    if (tab.dataset.mode !== currentMode) {
      setMode(tab.dataset.mode);
    }
  });
});

checkAndResetDaily();
updateDisplay();
