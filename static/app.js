const intervalInput = document.getElementById("intervalInput");
const stockInput = document.getElementById("stockInput");
const startButton = document.getElementById("startButton");
const stopButton = document.getElementById("stopButton");
const testButton = document.getElementById("testButton");
const stockCounter = document.getElementById("stockCounter");
const timeLeft = document.getElementById("timeLeft");
const subline = document.getElementById("subline");
const progressBar = document.getElementById("progressBar");
const statusBadge = document.getElementById("statusBadge");
const warningBox = document.getElementById("warningBox");

let audioContext = null;
let wakeLock = null;
let timerId = null;
let running = false;
let intervalSeconds = 10;
let totalStocks = 350;
let currentStock = 0;
let startTime = 0;
let nextBeepTime = 0;

function loadSavedValues() {
  const savedInterval = Number(localStorage.getItem("rebenTimerInterval"));
  const savedStocks = Number(localStorage.getItem("rebenTimerStocks"));

  if (Number.isFinite(savedInterval) && savedInterval > 0) {
    intervalInput.value = savedInterval;
  }

  if (Number.isFinite(savedStocks) && savedStocks > 0) {
    stockInput.value = savedStocks;
  }

  updateIdleDisplay();
}

function saveValues() {
  localStorage.setItem("rebenTimerInterval", String(intervalInput.value));
  localStorage.setItem("rebenTimerStocks", String(stockInput.value));
}

function showWarning(message) {
  warningBox.textContent = message;
  warningBox.hidden = false;
}

function clearWarning() {
  warningBox.textContent = "";
  warningBox.hidden = true;
}

function clampNumber(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

async function ensureAudio() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      showWarning("Dieses Gerät unterstützt Web Audio nicht. Der Pieps funktioniert hier leider nicht.");
      return null;
    }
    audioContext = new AudioContextClass();
  }

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  return audioContext;
}

function beep({ frequency = 200, duration = 0.8, volume = 2 } = {}) {
  if (!audioContext) return;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);

  gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(volume, audioContext.currentTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);

  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration + 0.03);
}

function doubleBeep() {
  beep({ frequency: 1600, duration: 0.18, volume: 1.0 });
  setTimeout(() => {
    beep({ frequency: 1600, duration: 0.18, volume: 1.0 });
  }, 260);
}

function successBeeps() {
  beep({ frequency: 880, duration: 0.13 });
  setTimeout(() => beep({ frequency: 1040, duration: 0.13 }), 180);
  setTimeout(() => beep({ frequency: 1240, duration: 0.22 }), 360);
}

function vibrate(pattern = [120]) {
  if ("vibrate" in navigator) {
    navigator.vibrate(pattern);
  }
}

async function requestWakeLock() {
  if (!("wakeLock" in navigator)) {
    showWarning("Wake Lock ist auf diesem Gerät/Browser nicht verfügbar. Bitte Bildschirm während des Wässerns eingeschaltet lassen.");
    return;
  }

  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => {
      wakeLock = null;
      if (running && !document.hidden) {
        showWarning("Wake Lock wurde freigegeben. Bitte prüfen, ob der Bildschirm aktiv bleibt.");
      }
    });
  } catch (error) {
    showWarning("Wake Lock konnte nicht aktiviert werden. Bitte Bildschirm während des Wässerns eingeschaltet lassen.");
  }
}

async function releaseWakeLock() {
  if (wakeLock) {
    try {
      await wakeLock.release();
    } catch (_) {
      // Nothing critical: the browser may already have released it.
    }
    wakeLock = null;
  }
}

function setUiRunning(isRunning) {
  running = isRunning;
  intervalInput.disabled = isRunning;
  stockInput.disabled = isRunning;
  startButton.disabled = isRunning;
  stopButton.disabled = !isRunning;

  statusBadge.className = isRunning ? "badge running" : "badge idle";
  statusBadge.textContent = isRunning ? "Läuft" : "Bereit";
}

function updateIdleDisplay() {
  const stocks = clampNumber(stockInput.value, 350, 1, 5000);
  stockCounter.textContent = `Stock 0 von ${stocks}`;
  timeLeft.textContent = "--";
  subline.textContent = "Start drücken, wenn du bereit bist.";
  progressBar.value = 0;
}

function updateDisplay(remainingMs) {
  const remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  stockCounter.textContent = `Stock ${currentStock} von ${totalStocks}`;
  timeLeft.textContent = String(remainingSeconds);
  progressBar.value = totalStocks > 0 ? (currentStock / totalStocks) * 100 : 0;

  if (currentStock <= 0) {
    subline.textContent = "Bereit für den ersten Stock.";
  } else {
    subline.textContent = "Beim Pieps zur nächsten Rebe weitergehen.";
  }
}

function finishTimer() {
  clearTimeout(timerId);
  timerId = null;
  setUiRunning(false);
  releaseWakeLock();

  currentStock = totalStocks;
  stockCounter.textContent = `Stock ${totalStocks} von ${totalStocks}`;
  timeLeft.textContent = "✓";
  subline.textContent = "Fertig.";
  progressBar.value = 100;
  statusBadge.className = "badge done";
  statusBadge.textContent = "Fertig";

  successBeeps();
  vibrate([150, 80, 150, 80, 300]);
}

function tick() {
  if (!running) return;

  const now = performance.now();
  let remainingMs = nextBeepTime - now;

  while (remainingMs <= 0 && running) {
    currentStock += 1;

    if (currentStock >= totalStocks) {
      finishTimer();
      return;
    }

  doubleBeep();
  vibrate([100, 80, 100]);

    nextBeepTime = startTime + (currentStock + 1) * intervalSeconds * 1000;
    remainingMs = nextBeepTime - performance.now();
  }

  updateDisplay(remainingMs);

  const delay = Math.min(250, Math.max(30, remainingMs));
  timerId = setTimeout(tick, delay);
}

async function startTimer() {
  clearWarning();

  intervalSeconds = clampNumber(intervalInput.value, 10, 1, 60);
  totalStocks = clampNumber(stockInput.value, 350, 1, 5000);
  intervalInput.value = intervalSeconds;
  stockInput.value = totalStocks;
  saveValues();

  await ensureAudio();
  if (!audioContext) return;

  await requestWakeLock();

  currentStock = 0;
  startTime = performance.now();
  nextBeepTime = startTime + intervalSeconds * 1000;

  setUiRunning(true);
  beep({ frequency: 660, duration: 0.08, volume: 0.2 });
  vibrate([60]);
  updateDisplay(intervalSeconds * 1000);

  clearTimeout(timerId);
  timerId = setTimeout(tick, 100);
}

async function stopTimer() {
  clearTimeout(timerId);
  timerId = null;
  setUiRunning(false);
  await releaseWakeLock();

  beep({ frequency: 220, duration: 0.12, volume: 0.25 });
  vibrate([80, 60, 80]);
  updateIdleDisplay();
}

startButton.addEventListener("click", startTimer);
stopButton.addEventListener("click", stopTimer);

testButton.addEventListener("click", async () => {
  clearWarning();
  await ensureAudio();
  beep();
  vibrate([100]);
});

intervalInput.addEventListener("change", () => {
  intervalInput.value = clampNumber(intervalInput.value, 10, 1, 60);
  saveValues();
  updateIdleDisplay();
});

stockInput.addEventListener("change", () => {
  stockInput.value = clampNumber(stockInput.value, 350, 1, 5000);
  saveValues();
  updateIdleDisplay();
});

document.addEventListener("visibilitychange", async () => {
  if (running && !document.hidden && !wakeLock) {
    await requestWakeLock();
  }
});

window.addEventListener("beforeunload", () => {
  if ("vibrate" in navigator) navigator.vibrate(0);
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js").catch(() => {
      // App still works without service worker.
    });
  });
}

loadSavedValues();
