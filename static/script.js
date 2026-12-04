// ---------- Settings ----------
const MAX_CHARS = 2000;
const MAX_HISTORY = 10;

const VOICE_NAMES = {
  en: { female: "Neerja", male: "Prabhat" },
  hi: { female: "Swara", male: "Madhur" },
  kn: { female: "Sapna", male: "Gagan" },
  ta: { female: "Pallavi", male: "Valluvar" },
  te: { female: "Shruti", male: "Mohan" },
  ml: { female: "Sobhana", male: "Midhun" }
};

const SAMPLES = {
  en: "Hello! Welcome to VoiceCraft. Type any text, choose a voice, and I will read it out for you.",
  hi: "नमस्ते! वॉइसक्राफ्ट में आपका स्वागत है। कोई भी टेक्स्ट लिखिए, और मैं उसे पढ़कर सुनाऊँगा।",
  kn: "ನಮಸ್ಕಾರ! ವಾಯ್ಸ್‌ಕ್ರಾಫ್ಟ್‌ಗೆ ಸ್ವಾಗತ. ನಿಮಗೆ ಬೇಕಾದ ಪಠ್ಯವನ್ನು ಬರೆಯಿರಿ, ನಾನು ಅದನ್ನು ಓದುತ್ತೇನೆ.",
  ta: "வணக்கம்! வாய்ஸ்கிராஃப்டுக்கு உங்களை வரவேற்கிறோம். நீங்கள் எழுதும் உரையை நான் படித்துக் காட்டுவேன்.",
  te: "నమస్కారం! వాయిస్‌క్రాఫ్ట్‌కు స్వాగతం. మీరు రాసిన టెక్స్ట్‌ను నేను చదివి వినిపిస్తాను.",
  ml: "നമസ്കാരം! വോയ്സ്ക്രാഫ്റ്റിലേക്ക് സ്വാഗതം. നിങ്ങൾ എഴുതുന്ന വാചകം ഞാൻ വായിച്ചു കേൾപ്പിക്കും."
};

// ---------- Elements ----------
const $ = (id) => document.getElementById(id);

const textEl = $("text");
const counterEl = $("counter");
const meterFill = $("meter-fill");
const langEl = $("lang");
const femaleBtn = $("btn-female");
const maleBtn = $("btn-male");
const nameFemale = $("name-female");
const nameMale = $("name-male");
const speedEl = $("speed");
const speedLabel = $("speed-label");
const speakBtn = $("speak-btn");
const clearBtn = $("clear-btn");
const sampleBtn = $("sample-btn");
const statusEl = $("status");
const themeToggle = $("theme-toggle");

const playerCard = $("player-card");
const playerTag = $("player-tag");
const audio = $("audio");
const playBtn = $("play-btn");
const wave = $("wave");
const seek = $("seek");
const timeCurrent = $("time-current");
const timeTotal = $("time-total");
const downloadLink = $("download-link");

const historyEl = $("history");
const clearHistoryBtn = $("clear-history");
const toastEl = $("toast");

let gender = "female";
let history = [];
let toastTimer = null;

// ---------- Toast ----------
function showToast(message, type) {
  toastEl.textContent = message;
  toastEl.className = "toast show " + (type || "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.className = "toast " + (type || "");
  }, 3000);
}

// ---------- Theme ----------
themeToggle.addEventListener("click", () => {
  const html = document.documentElement;
  const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
  html.setAttribute("data-theme", next);
  try { localStorage.setItem("theme", next); } catch (e) {}
});

// ---------- Character counter ----------
function updateCounter() {
  const n = textEl.value.length;
  const pct = Math.min(100, (n / MAX_CHARS) * 100);
  counterEl.textContent = n + " / " + MAX_CHARS;
  meterFill.style.width = pct + "%";
  meterFill.className = "meter-fill" + (n >= MAX_CHARS ? " full" : n >= MAX_CHARS * 0.85 ? " warn" : "");
}
textEl.addEventListener("input", updateCounter);

// ---------- Voice selection ----------
function updateVoiceNames() {
  const names = VOICE_NAMES[langEl.value];
  nameFemale.textContent = names.female;
  nameMale.textContent = names.male;
}
langEl.addEventListener("change", updateVoiceNames);

function setGender(g) {
  gender = g;
  femaleBtn.classList.toggle("active", g === "female");
  maleBtn.classList.toggle("active", g === "male");
}
femaleBtn.addEventListener("click", () => setGender("female"));
maleBtn.addEventListener("click", () => setGender("male"));

// ---------- Speed slider ----------
function speedText(v) {
  v = Number(v);
  const word = v === 0 ? "Normal" : v < 0 ? "Slower" : "Faster";
  const sign = v > 0 ? "+" : "";
  return word + " (" + sign + v + "%)";
}
speedEl.addEventListener("input", () => {
  speedLabel.textContent = speedText(speedEl.value);
});

// ---------- Sample and clear ----------
sampleBtn.addEventListener("click", () => {
  textEl.value = SAMPLES[langEl.value];
  updateCounter();
  textEl.focus();
});

clearBtn.addEventListener("click", () => {
  textEl.value = "";
  updateCounter();
  setStatus("", "");
  textEl.focus();
});

// ---------- Status ----------
function setStatus(message, type) {
  statusEl.className = "status " + (type || "");
  statusEl.textContent = message;
}

// ---------- Custom audio player ----------
function formatTime(seconds) {
  if (!isFinite(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m + ":" + String(s).padStart(2, "0");
}

function showAudio(url, label, filename) {
  audio.src = url;
  downloadLink.href = url;
  downloadLink.download = filename || "speech.mp3";
  playerTag.textContent = label;
  playerCard.hidden = false;
  seek.value = 0;
  timeCurrent.textContent = "0:00";
  audio.play().catch(() => {});
}

playBtn.addEventListener("click", () => {
  if (!audio.src) return;
  if (audio.paused) {
    audio.play().catch(() => {});
  } else {
    audio.pause();
  }
});

audio.addEventListener("play", () => {
  playBtn.classList.add("playing");
  wave.classList.add("playing");
});
audio.addEventListener("pause", () => {
  playBtn.classList.remove("playing");
  wave.classList.remove("playing");
});
audio.addEventListener("ended", () => {
  playBtn.classList.remove("playing");
  wave.classList.remove("playing");
  seek.value = 0;
  timeCurrent.textContent = "0:00";
});
audio.addEventListener("loadedmetadata", () => {
  timeTotal.textContent = formatTime(audio.duration);
});
audio.addEventListener("timeupdate", () => {
  if (audio.duration) {
    seek.value = (audio.currentTime / audio.duration) * 100;
  }
  timeCurrent.textContent = formatTime(audio.currentTime);
});
seek.addEventListener("input", () => {
  if (audio.duration) {
    audio.currentTime = (seek.value / 100) * audio.duration;
  }
});

// ---------- History ----------
function iconDownload() {
  return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 11l5 5 5-5M5 21h14"/></svg>';
}
function iconPlay() {
  return '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
}
function iconTrash() {
  return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>';
}

function renderHistory() {
  historyEl.innerHTML = "";
  clearHistoryBtn.hidden = history.length === 0;

  if (history.length === 0) {
    historyEl.innerHTML =
      '<div class="empty">' +
      '<div class="empty-icon"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/></svg></div>' +
      "<p>Nothing yet. Your generated audio will appear here.</p></div>";
    return;
  }

  history.forEach((item) => {
    const row = document.createElement("div");
    row.className = "history-item";

    const badge = document.createElement("div");
    badge.className = "history-badge";
    badge.textContent = item.lang.toUpperCase();

    const info = document.createElement("div");
    info.className = "history-info";
    const t = document.createElement("div");
    t.className = "history-text";
    t.textContent = item.text;
    const m = document.createElement("div");
    m.className = "history-meta";
    m.textContent = item.label + " \u00B7 " + item.time;
    info.appendChild(t);
    info.appendChild(m);

    const actions = document.createElement("div");
    actions.className = "history-actions";

    const play = document.createElement("button");
    play.className = "small-btn";
    play.type = "button";
    play.title = "Play";
    play.innerHTML = iconPlay();
    play.addEventListener("click", () => showAudio(item.url, item.label, item.filename));

    const dl = document.createElement("a");
    dl.className = "small-btn";
    dl.href = item.url;
    dl.download = item.filename;
    dl.title = "Download";
    dl.innerHTML = iconDownload();

    const del = document.createElement("button");
    del.className = "small-btn delete";
    del.type = "button";
    del.title = "Delete";
    del.innerHTML = iconTrash();
    del.addEventListener("click", () => removeFromHistory(item.id));

    actions.appendChild(play);
    actions.appendChild(dl);
    actions.appendChild(del);

    row.appendChild(badge);
    row.appendChild(info);
    row.appendChild(actions);
    historyEl.appendChild(row);
  });
}

function addToHistory(text, label, lang, url) {
  const id = Date.now();
  history.unshift({
    id: id,
    text: text,
    label: label,
    lang: lang,
    url: url,
    filename: "voicecraft-" + id + ".mp3",
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });
  if (history.length > MAX_HISTORY) {
    const removed = history.pop();
    URL.revokeObjectURL(removed.url);
  }
  renderHistory();
  return history[0];
}

function removeFromHistory(id) {
  const index = history.findIndex((h) => h.id === id);
  if (index === -1) return;
  URL.revokeObjectURL(history[index].url);
  history.splice(index, 1);
  renderHistory();
}

clearHistoryBtn.addEventListener("click", () => {
  history.forEach((h) => URL.revokeObjectURL(h.url));
  history = [];
  renderHistory();
});

// ---------- Generate speech ----------
async function speak() {
  const text = textEl.value.trim();
  if (!text) {
    setStatus("Please type some text first.", "error");
    showToast("Please type some text first", "error");
    textEl.focus();
    return;
  }

  const lang = langEl.value;
  const voice = lang + "-" + gender;
  const speed = Number(speedEl.value);
  const rate = (speed >= 0 ? "+" : "") + speed + "%";
  const label =
    langEl.options[langEl.selectedIndex].text.split(" - ")[0] +
    " \u00B7 " + VOICE_NAMES[lang][gender];

  speakBtn.disabled = true;
  speakBtn.classList.add("loading");
  speakBtn.querySelector(".btn-label").textContent = "Generating...";
  setStatus("", "");

  try {
    const res = await fetch("/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text, voice: voice, rate: rate })
    });

    if (!res.ok) {
      let message = "Something went wrong (code " + res.status + ")";
      try {
        const err = await res.json();
        if (typeof err.detail === "string") message = err.detail;
      } catch (e) {}
      throw new Error(message);
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const item = addToHistory(text, label, lang, url);
    showAudio(url, label, item.filename);
    setStatus("Done! Your audio is ready.", "success");
    showToast("Audio generated", "success");
  } catch (e) {
    setStatus("Error: " + e.message, "error");
    showToast("Could not generate audio", "error");
  } finally {
    speakBtn.disabled = false;
    speakBtn.classList.remove("loading");
    speakBtn.querySelector(".btn-label").textContent = "Generate Speech";
  }
}

speakBtn.addEventListener("click", speak);

textEl.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.key === "Enter") speak();
});

// ---------- Start ----------
updateCounter();
updateVoiceNames();
renderHistory();