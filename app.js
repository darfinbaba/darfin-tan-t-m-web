const MODES = {
  sovalye: {
    label: "Şövalye Modu",
    bg: "sovalye.jpg",
    logo: "logo.png",
    audio: "sarki.mp3",
    barColor: "#38bdf8",
    ringColor: "#7dd3fc"
  },
  yavuz: {
    label: "Yavuz Sultan Selim Modu",
    bg: "yavuz.jpg",
    logo: "logo.png",
    audio: "yavuz.mp3",
    barColor: "#f59e0b",
    ringColor: "#fbbf24"
  },
  tlou: {
    label: "The Last of Us Modu",
    bg: "the-last-of-us-part-2.jpg",
    logo: "the-last-of-us.png",
    audio: "the-last-of-us-music.mp3",
    barColor: "#e5e7eb",
    ringColor: "#9ca3af"
  }
};

const bgLayer = document.getElementById("bgLayer");
const modeButtons = document.querySelectorAll(".mode-btn");
const statusLabel = document.getElementById("statusLabel");
const audioPlayer = document.getElementById("audioPlayer");

const centerPlayBtn = document.getElementById("centerPlayBtn");
const centerIcon = document.getElementById("centerIcon");
const barPlayBtn = document.getElementById("barPlayBtn");
const muteBtn = document.getElementById("muteBtn");
const seekBar = document.getElementById("seekBar");
const volumeBar = document.getElementById("volumeBar");
const volumePercent = document.getElementById("volumePercent");
const currentTimeEl = document.getElementById("currentTime");
const durationTimeEl = document.getElementById("durationTime");

const canvas = document.getElementById("visualizerCanvas");
const ctx = canvas.getContext("2d");

let currentMode = "sovalye";
const logoImg = new Image();

function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function updatePlayUI() {
  const isPlaying = !audioPlayer.paused;
  centerIcon.textContent = isPlaying ? "❚❚" : "▶";
  barPlayBtn.textContent = isPlaying ? "❚❚" : "▶";

  const cfg = MODES[currentMode];
  const stateText = isPlaying ? "Çalıyor" : "Hazır";
  statusLabel.textContent = `${cfg.label} • ${stateText} (${cfg.audio})`;
}

function applyVolume() {
  const vol = parseFloat(volumeBar.value);
  const muted = audioPlayer.muted || vol === 0;

  audioPlayer.volume = muted ? 0 : Math.min(1, Math.max(0, vol));
  volumePercent.textContent = `${Math.round((muted ? 0 : vol) * 100)}%`;
  muteBtn.textContent = muted ? "🔇" : vol < 0.45 ? "🔉" : "🔊";
}

function setMode(modeKey, autoPlay = false) {
  const cfg = MODES[modeKey];
  if (!cfg) return;

  currentMode = modeKey;

  modeButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === modeKey);
  });

  bgLayer.style.backgroundImage = `url("${cfg.bg}")`;
  logoImg.src = cfg.logo;

  const wasPlaying = !audioPlayer.paused;
  audioPlayer.src = cfg.audio;
  audioPlayer.load();
  applyVolume();
  seekBar.value = 0;
  currentTimeEl.textContent = "00:00";

  if (autoPlay || wasPlaying) {
    audioPlayer.play().catch(() => {});
  }

  updatePlayUI();
}

async function togglePlay() {
  applyVolume();
  if (audioPlayer.paused) {
    try {
      await audioPlayer.play();
    } catch (e) {}
  } else {
    audioPlayer.pause();
  }
  updatePlayUI();
}

centerPlayBtn.addEventListener("click", togglePlay);
barPlayBtn.addEventListener("click", togglePlay);

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    setMode(btn.dataset.mode, true);
  });
});

muteBtn.addEventListener("click", () => {
  audioPlayer.muted = !audioPlayer.muted;
  if (!audioPlayer.muted && parseFloat(volumeBar.value) === 0) {
    volumeBar.value = 0.6;
  }
  applyVolume();
});

volumeBar.addEventListener("input", () => {
  if (parseFloat(volumeBar.value) > 0) {
    audioPlayer.muted = false;
  }
  applyVolume();
});

seekBar.addEventListener("input", () => {
  if (!isFinite(audioPlayer.duration) || audioPlayer.duration <= 0) return;
  audioPlayer.currentTime = (parseFloat(seekBar.value) / 100) * audioPlayer.duration;
});

audioPlayer.addEventListener("timeupdate", () => {
  currentTimeEl.textContent = formatTime(audioPlayer.currentTime);
  if (isFinite(audioPlayer.duration) && audioPlayer.duration > 0) {
    seekBar.value = (audioPlayer.currentTime / audioPlayer.duration) * 100;
  }
});

audioPlayer.addEventListener("loadedmetadata", () => {
  durationTimeEl.textContent = formatTime(audioPlayer.duration);
});

audioPlayer.addEventListener("play", updatePlayUI);
audioPlayer.addEventListener("pause", updatePlayUI);
audioPlayer.addEventListener("ended", () => {
  seekBar.value = 0;
  updatePlayUI();
});

function drawVisualizer(now) {
  requestAnimationFrame(drawVisualizer);

  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const baseRadius = 112;
  const bars = 84;
  const cfg = MODES[currentMode];

  ctx.clearRect(0, 0, w, h);

  const isAudible = !audioPlayer.paused && !audioPlayer.muted && audioPlayer.volume > 0;
  const volBoost = isAudible ? 0.45 + audioPlayer.volume * 0.55 : 0;

  for (let i = 0; i < bars; i++) {
    const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
    let amp = 0.06;

    if (isAudible) {
      const t = now * 0.0055;
      const wave1 = Math.sin(t * 2.3 + i * 0.36) * 0.5 + 0.5;
      const wave2 = Math.cos(t * 3.6 - i * 0.24) * 0.5 + 0.5;
      const beat = Math.sin(t * 4.8) * 0.5 + 0.5;
      amp = 0.14 + (wave1 * 0.42 + wave2 * 0.28 + beat * 0.3) * 0.72 * volBoost;
    }

    const barLen = 6 + amp * 54;
    const x1 = cx + Math.cos(angle) * (baseRadius + 6);
    const y1 = cy + Math.sin(angle) * (baseRadius + 6);
    const x2 = cx + Math.cos(angle) * (baseRadius + 6 + barLen);
    const y2 = cy + Math.sin(angle) * (baseRadius + 6 + barLen);

    ctx.strokeStyle = cfg.barColor;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.strokeStyle = cfg.ringColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, baseRadius + 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, baseRadius - 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (logoImg.complete && logoImg.naturalWidth > 0) {
    const imgSize = Math.max(logoImg.naturalWidth, logoImg.naturalHeight);
    const sx = (logoImg.naturalWidth - imgSize) / 2;
    const sy = (logoImg.naturalHeight - imgSize) / 2;
    ctx.drawImage(
      logoImg,
      sx,
      sy,
      imgSize,
      imgSize,
      cx - baseRadius,
      cy - baseRadius,
      baseRadius * 2,
      baseRadius * 2
    );
  } else {
    ctx.fillStyle = "#111827";
    ctx.fillRect(cx - baseRadius, cy - baseRadius, baseRadius * 2, baseRadius * 2);
  }
  ctx.restore();
}

applyVolume();
setMode("sovalye", false);
requestAnimationFrame(drawVisualizer);