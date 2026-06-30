const STORAGE_KEYS = {
  studyNotes: "summerPlannerStudyNotes",
  codeNotes: "summerPlannerCodeNotes",
  markdownNotes: "summerPlannerMarkdownNotes",
  galleryImages: "summerPlannerGalleryImages",
  timerSettings: "summerPlannerTimerSettings"
};

const state = {
  studyNotes: loadData(STORAGE_KEYS.studyNotes, []),
  codeNotes: loadData(STORAGE_KEYS.codeNotes, []),
  markdownNotes: loadData(STORAGE_KEYS.markdownNotes, []),
  galleryImages: loadData(STORAGE_KEYS.galleryImages, []),
  basicTimer: {
    intervalId: null,
    remainingSeconds: 30 * 60,
    isRunning: false
  },
  pomodoro: {
    intervalId: null,
    remainingSeconds: 25 * 60,
    isRunning: false,
    mode: "focus",
    completedFocusSessions: Number(localStorage.getItem("summerPlannerPomodoroCount")) || 0
  }
};

const tabButtons = document.querySelectorAll(".tab-button");
const sections = document.querySelectorAll(".content-section");

const todayText = document.getElementById("todayText");
const customMinutes = document.getElementById("customMinutes");
const basicTimerDisplay = document.getElementById("basicTimerDisplay");
const pomodoroDisplay = document.getElementById("pomodoroDisplay");
const pomodoroModeText = document.getElementById("pomodoroModeText");
const pomodoroCount = document.getElementById("pomodoroCount");

const focusMinutes = document.getElementById("focusMinutes");
const shortBreakMinutes = document.getElementById("shortBreakMinutes");
const longBreakMinutes = document.getElementById("longBreakMinutes");
const longBreakInterval = document.getElementById("longBreakInterval");

const studyNoteForm = document.getElementById("studyNoteForm");
const studyTitle = document.getElementById("studyTitle");
const studyContent = document.getElementById("studyContent");
const studyNoteList = document.getElementById("studyNoteList");

const codeNoteForm = document.getElementById("codeNoteForm");
const codeTitle = document.getElementById("codeTitle");
const codeLanguage = document.getElementById("codeLanguage");
const codeContent = document.getElementById("codeContent");
const codeNoteList = document.getElementById("codeNoteList");

const markdownTitle = document.getElementById("markdownTitle");
const markdownInput = document.getElementById("markdownInput");
const markdownPreview = document.getElementById("markdownPreview");
const saveMarkdown = document.getElementById("saveMarkdown");
const markdownNoteList = document.getElementById("markdownNoteList");

const imageForm = document.getElementById("imageForm");
const imageTitle = document.getElementById("imageTitle");
const imageFile = document.getElementById("imageFile");
const galleryGrid = document.getElementById("galleryGrid");

function init() {
  todayText.textContent = new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long"
  }).format(new Date());

  bindEvents();
  loadTimerSettings();
  renderBasicTimer();
  renderPomodoro();
  renderStudyNotes();
  renderCodeNotes();
  renderMarkdownPreview();
  renderMarkdownNotes();
  renderGallery();
}

function bindEvents() {
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => showSection(button.dataset.section));
  });

  customMinutes.addEventListener("change", resetBasicTimer);
  document.getElementById("startBasicTimer").addEventListener("click", startBasicTimer);
  document.getElementById("pauseBasicTimer").addEventListener("click", pauseBasicTimer);
  document.getElementById("resetBasicTimer").addEventListener("click", resetBasicTimer);

  [focusMinutes, shortBreakMinutes, longBreakMinutes, longBreakInterval].forEach((input) => {
    input.addEventListener("change", () => {
      saveTimerSettings();
      if (!state.pomodoro.isRunning) resetPomodoro();
    });
  });

  document.getElementById("startPomodoro").addEventListener("click", startPomodoro);
  document.getElementById("pausePomodoro").addEventListener("click", pausePomodoro);
  document.getElementById("resetPomodoro").addEventListener("click", resetPomodoro);

  studyNoteForm.addEventListener("submit", saveStudyNote);
  codeNoteForm.addEventListener("submit", saveCodeNote);
  markdownInput.addEventListener("input", renderMarkdownPreview);
  saveMarkdown.addEventListener("click", saveMarkdownNote);
  imageForm.addEventListener("submit", saveImage);
}

function showSection(sectionId) {
  sections.forEach((section) => section.classList.toggle("active", section.id === sectionId));
  tabButtons.forEach((button) => button.classList.toggle("active", button.dataset.section === sectionId));
}

function startBasicTimer() {
  if (state.basicTimer.isRunning) return;

  if (state.basicTimer.remainingSeconds <= 0) {
    state.basicTimer.remainingSeconds = getMinutesValue(customMinutes, 30) * 60;
  }

  state.basicTimer.isRunning = true;
  state.basicTimer.intervalId = setInterval(() => {
    state.basicTimer.remainingSeconds -= 1;
    renderBasicTimer();

    if (state.basicTimer.remainingSeconds <= 0) {
      pauseBasicTimer();
      alert("일반 타이머가 종료되었습니다. 수고했어요! 🌊");
    }
  }, 1000);
}

function pauseBasicTimer() {
  state.basicTimer.isRunning = false;
  clearInterval(state.basicTimer.intervalId);
}

function resetBasicTimer() {
  pauseBasicTimer();
  state.basicTimer.remainingSeconds = getMinutesValue(customMinutes, 30) * 60;
  renderBasicTimer();
}

function renderBasicTimer() {
  basicTimerDisplay.textContent = formatTime(state.basicTimer.remainingSeconds);
}

function startPomodoro() {
  if (state.pomodoro.isRunning) return;

  state.pomodoro.isRunning = true;
  state.pomodoro.intervalId = setInterval(() => {
    state.pomodoro.remainingSeconds -= 1;
    renderPomodoro();

    if (state.pomodoro.remainingSeconds <= 0) {
      switchPomodoroMode();
    }
  }, 1000);
}

function pausePomodoro() {
  state.pomodoro.isRunning = false;
  clearInterval(state.pomodoro.intervalId);
}

function resetPomodoro() {
  pausePomodoro();
  state.pomodoro.mode = "focus";
  state.pomodoro.remainingSeconds = getMinutesValue(focusMinutes, 25) * 60;
  renderPomodoro();
}

function switchPomodoroMode() {
  pausePomodoro();

  if (state.pomodoro.mode === "focus") {
    state.pomodoro.completedFocusSessions += 1;
    localStorage.setItem("summerPlannerPomodoroCount", state.pomodoro.completedFocusSessions);

    const interval = getMinutesValue(longBreakInterval, 4);
    const isLongBreak = state.pomodoro.completedFocusSessions % interval === 0;
    state.pomodoro.mode = isLongBreak ? "longBreak" : "shortBreak";
    state.pomodoro.remainingSeconds = getMinutesValue(isLongBreak ? longBreakMinutes : shortBreakMinutes, isLongBreak ? 15 : 5) * 60;
    alert(isLongBreak ? "긴 휴식 시간입니다! 🍍" : "짧은 휴식 시간입니다! 🍉");
  } else {
    state.pomodoro.mode = "focus";
    state.pomodoro.remainingSeconds = getMinutesValue(focusMinutes, 25) * 60;
    alert("다시 집중 시간입니다! 🌴");
  }

  renderPomodoro();
}

function renderPomodoro() {
  pomodoroDisplay.textContent = formatTime(state.pomodoro.remainingSeconds);
  pomodoroCount.textContent = state.pomodoro.completedFocusSessions;

  const modeLabels = {
    focus: "집중 중",
    shortBreak: "짧은 휴식",
    longBreak: "긴 휴식"
  };

  pomodoroModeText.textContent = state.pomodoro.isRunning
    ? modeLabels[state.pomodoro.mode]
    : `${modeLabels[state.pomodoro.mode]} 준비`;
}

function saveStudyNote(event) {
  event.preventDefault();

  const note = {
    id: Date.now(),
    title: studyTitle.value.trim(),
    content: studyContent.value.trim(),
    createdAt: getDateString()
  };

  state.studyNotes.unshift(note);
  saveData(STORAGE_KEYS.studyNotes, state.studyNotes);
  studyNoteForm.reset();
  renderStudyNotes();
}

function renderStudyNotes() {
  studyNoteList.innerHTML = "";
  studyNoteList.classList.toggle("no-data", state.studyNotes.length === 0);

  state.studyNotes.forEach((note) => {
    const item = createNoteItem(note, note.content, [
      createButton("삭제", "ghost", () => deleteStudyNote(note.id))
    ]);
    studyNoteList.appendChild(item);
  });
}

function deleteStudyNote(id) {
  state.studyNotes = state.studyNotes.filter((note) => note.id !== id);
  saveData(STORAGE_KEYS.studyNotes, state.studyNotes);
  renderStudyNotes();
}

function saveCodeNote(event) {
  event.preventDefault();

  const note = {
    id: Date.now(),
    title: codeTitle.value.trim(),
    language: codeLanguage.value,
    code: codeContent.value,
    createdAt: getDateString()
  };

  state.codeNotes.unshift(note);
  saveData(STORAGE_KEYS.codeNotes, state.codeNotes);
  codeNoteForm.reset();
  renderCodeNotes();
}

function renderCodeNotes() {
  codeNoteList.innerHTML = "";
  codeNoteList.classList.toggle("no-data", state.codeNotes.length === 0);

  state.codeNotes.forEach((note) => {
    const item = document.createElement("article");
    item.className = "note-item";
    item.innerHTML = `
      <h4>${escapeHtml(note.title)}</h4>
      <div class="note-meta">${escapeHtml(note.language)} · ${note.createdAt}</div>
      <pre class="code-block"><code>${escapeHtml(note.code)}</code></pre>
    `;

    const actions = document.createElement("div");
    actions.className = "note-actions";
    actions.append(
      createButton("복사", "primary", () => copyCode(note.code)),
      createButton("삭제", "ghost", () => deleteCodeNote(note.id))
    );
    item.appendChild(actions);
    codeNoteList.appendChild(item);
  });
}

function copyCode(code) {
  navigator.clipboard.writeText(code)
    .then(() => alert("코드가 복사되었습니다."))
    .catch(() => alert("복사에 실패했습니다. 브라우저 권한을 확인하세요."));
}

function deleteCodeNote(id) {
  state.codeNotes = state.codeNotes.filter((note) => note.id !== id);
  saveData(STORAGE_KEYS.codeNotes, state.codeNotes);
  renderCodeNotes();
}

function saveMarkdownNote() {
  const title = markdownTitle.value.trim() || "제목 없는 마크다운 노트";
  const content = markdownInput.value.trim();

  if (!content) {
    alert("마크다운 내용을 입력하세요.");
    return;
  }

  const note = {
    id: Date.now(),
    title,
    content,
    createdAt: getDateString()
  };

  state.markdownNotes.unshift(note);
  saveData(STORAGE_KEYS.markdownNotes, state.markdownNotes);
  markdownTitle.value = "";
  markdownInput.value = "";
  renderMarkdownPreview();
  renderMarkdownNotes();
}

function renderMarkdownPreview() {
  markdownPreview.innerHTML = parseMarkdown(markdownInput.value || "미리보기가 여기에 표시됩니다.");
}

function renderMarkdownNotes() {
  markdownNoteList.innerHTML = "";
  markdownNoteList.classList.toggle("no-data", state.markdownNotes.length === 0);

  state.markdownNotes.forEach((note) => {
    const item = document.createElement("article");
    item.className = "note-item";
    item.innerHTML = `
      <h4>${escapeHtml(note.title)}</h4>
      <div class="note-meta">Markdown · ${note.createdAt}</div>
      <div class="markdown-preview">${parseMarkdown(note.content)}</div>
    `;

    const actions = document.createElement("div");
    actions.className = "note-actions";
    actions.append(
      createButton("불러오기", "primary", () => loadMarkdownNote(note)),
      createButton("삭제", "ghost", () => deleteMarkdownNote(note.id))
    );
    item.appendChild(actions);
    markdownNoteList.appendChild(item);
  });
}

function loadMarkdownNote(note) {
  markdownTitle.value = note.title;
  markdownInput.value = note.content;
  renderMarkdownPreview();
  showSection("markdownSection");
}

function deleteMarkdownNote(id) {
  state.markdownNotes = state.markdownNotes.filter((note) => note.id !== id);
  saveData(STORAGE_KEYS.markdownNotes, state.markdownNotes);
  renderMarkdownNotes();
}

function saveImage(event) {
  event.preventDefault();

  const file = imageFile.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    const imageItem = {
      id: Date.now(),
      title: imageTitle.value.trim(),
      src: reader.result,
      createdAt: getDateString()
    };

    state.galleryImages.unshift(imageItem);
    saveData(STORAGE_KEYS.galleryImages, state.galleryImages);
    imageForm.reset();
    renderGallery();
  };
  reader.readAsDataURL(file);
}

function renderGallery() {
  galleryGrid.innerHTML = "";
  galleryGrid.classList.toggle("no-data", state.galleryImages.length === 0);

  state.galleryImages.forEach((image) => {
    const item = document.createElement("article");
    item.className = "gallery-item";
    item.innerHTML = `
      <img src="${image.src}" alt="${escapeHtml(image.title)}" />
      <div class="gallery-body">
        <h4>${escapeHtml(image.title)}</h4>
        <p class="note-meta">${image.createdAt}</p>
      </div>
    `;

    const actions = document.createElement("div");
    actions.className = "note-actions";
    actions.appendChild(createButton("삭제", "ghost", () => deleteImage(image.id)));
    item.querySelector(".gallery-body").appendChild(actions);
    galleryGrid.appendChild(item);
  });
}

function deleteImage(id) {
  state.galleryImages = state.galleryImages.filter((image) => image.id !== id);
  saveData(STORAGE_KEYS.galleryImages, state.galleryImages);
  renderGallery();
}

function createNoteItem(note, content, actionButtons) {
  const item = document.createElement("article");
  item.className = "note-item";
  item.innerHTML = `
    <h4>${escapeHtml(note.title)}</h4>
    <div class="note-meta">${note.createdAt}</div>
    <div class="note-content">${escapeHtml(content)}</div>
  `;

  const actions = document.createElement("div");
  actions.className = "note-actions";
  actionButtons.forEach((button) => actions.appendChild(button));
  item.appendChild(actions);
  return item;
}

function createButton(text, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  if (className) button.className = className;
  button.addEventListener("click", onClick);
  return button;
}

function parseMarkdown(markdown) {
  const escaped = escapeHtml(markdown);
  const lines = escaped.split("\n");
  let html = "";
  let inList = false;

  lines.forEach((line) => {
    const trimmed = line.trim();

    if (trimmed.startsWith("- ")) {
      if (!inList) {
        html += "<ul>";
        inList = true;
      }
      html += `<li>${applyInlineMarkdown(trimmed.slice(2))}</li>`;
      return;
    }

    if (inList) {
      html += "</ul>";
      inList = false;
    }

    if (trimmed.startsWith("### ")) {
      html += `<h3>${applyInlineMarkdown(trimmed.slice(4))}</h3>`;
    } else if (trimmed.startsWith("## ")) {
      html += `<h2>${applyInlineMarkdown(trimmed.slice(3))}</h2>`;
    } else if (trimmed.startsWith("# ")) {
      html += `<h1>${applyInlineMarkdown(trimmed.slice(2))}</h1>`;
    } else if (trimmed === "") {
      html += "<br />";
    } else {
      html += `<p>${applyInlineMarkdown(trimmed)}</p>`;
    }
  });

  if (inList) html += "</ul>";
  return html;
}

function applyInlineMarkdown(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/`(.*?)`/g, "<code>$1</code>");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function getMinutesValue(input, fallback) {
  const value = Number(input.value);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function getDateString() {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date());
}

function loadData(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    console.warn(`${key} 데이터를 불러오지 못했습니다.`, error);
    return fallback;
  }
}

function saveData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function loadTimerSettings() {
  const settings = loadData(STORAGE_KEYS.timerSettings, null);
  if (!settings) return;

  customMinutes.value = settings.customMinutes || 30;
  focusMinutes.value = settings.focusMinutes || 25;
  shortBreakMinutes.value = settings.shortBreakMinutes || 5;
  longBreakMinutes.value = settings.longBreakMinutes || 15;
  longBreakInterval.value = settings.longBreakInterval || 4;

  state.basicTimer.remainingSeconds = getMinutesValue(customMinutes, 30) * 60;
  state.pomodoro.remainingSeconds = getMinutesValue(focusMinutes, 25) * 60;
}

function saveTimerSettings() {
  saveData(STORAGE_KEYS.timerSettings, {
    customMinutes: getMinutesValue(customMinutes, 30),
    focusMinutes: getMinutesValue(focusMinutes, 25),
    shortBreakMinutes: getMinutesValue(shortBreakMinutes, 5),
    longBreakMinutes: getMinutesValue(longBreakMinutes, 15),
    longBreakInterval: getMinutesValue(longBreakInterval, 4)
  });
}

window.addEventListener("beforeunload", saveTimerSettings);
init();
