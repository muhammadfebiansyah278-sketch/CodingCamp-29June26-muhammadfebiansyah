/* ==========================================================================
   Storage keys
   ========================================================================== */
const STORAGE = {
  name: "dashboard_name",
  theme: "dashboard_theme",
  tasks: "dashboard_tasks",
  links: "dashboard_links",
};

/* ==========================================================================
   Theme (Challenge: Light / Dark mode)
   ========================================================================== */
function initTheme() {
  const saved = localStorage.getItem(STORAGE.theme);
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  applyTheme(theme);

  document.getElementById("themeToggle").addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem(STORAGE.theme, next);
  });
}

function applyTheme(theme) {
  if (theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
}

/* ==========================================================================
   Clock, date & greeting (Challenge: Custom name in greeting)
   ========================================================================== */
function initGreeting() {
  const clockEl = document.getElementById("clock");
  const dateEl = document.getElementById("date");
  const greetingWordEl = document.getElementById("greetingWord");
  const nameBtn = document.getElementById("nameBtn");
  const nameEditor = document.getElementById("nameEditor");
  const nameInput = document.getElementById("nameInput");
  const nameSave = document.getElementById("nameSave");
  const nameCancel = document.getElementById("nameCancel");

  function greetingForHour(hour) {
    if (hour < 5) return "Good Night";
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    if (hour < 21) return "Good Evening";
    return "Good Night";
  }

  function renderName() {
    const savedName = localStorage.getItem(STORAGE.name);
    nameBtn.textContent = savedName && savedName.trim() ? savedName.trim() : "friend";
  }

  function tick() {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString(undefined, { hour12: false });
    dateEl.textContent = now.toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    greetingWordEl.textContent = greetingForHour(now.getHours());
  }

  renderName();
  tick();
  setInterval(tick, 1000);

  nameBtn.addEventListener("click", () => {
    nameInput.value = localStorage.getItem(STORAGE.name) || "";
    nameEditor.classList.remove("hidden");
    nameInput.focus();
  });

  nameSave.addEventListener("click", saveName);
  nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") saveName();
    if (e.key === "Escape") closeNameEditor();
  });
  nameCancel.addEventListener("click", closeNameEditor);

  function saveName() {
    const value = nameInput.value.trim();
    if (value) {
      localStorage.setItem(STORAGE.name, value);
    } else {
      localStorage.removeItem(STORAGE.name);
    }
    renderName();
    closeNameEditor();
  }

  function closeNameEditor() {
    nameEditor.classList.add("hidden");
  }
}

/* ==========================================================================
   Focus timer
   ========================================================================== */
function initTimer() {
  const DEFAULT_SECONDS = 25 * 60;
  const CIRCUMFERENCE = 2 * Math.PI * 88; // matches r=88 in the SVG dial

  const display = document.getElementById("timerDisplay");
  const progress = document.getElementById("dialProgress");
  const startBtn = document.getElementById("timerStart");
  const stopBtn = document.getElementById("timerStop");
  const resetBtn = document.getElementById("timerReset");
  const timerCard = document.querySelector(".timer-card");

  let remaining = DEFAULT_SECONDS;
  let intervalId = null;

  progress.style.strokeDasharray = `${CIRCUMFERENCE}`;

  function render() {
    const mins = Math.floor(remaining / 60).toString().padStart(2, "0");
    const secs = Math.floor(remaining % 60).toString().padStart(2, "0");
    display.textContent = `${mins}:${secs}`;

    const fraction = remaining / DEFAULT_SECONDS;
    progress.style.strokeDashoffset = `${CIRCUMFERENCE * (1 - fraction)}`;
  }

  function start() {
    if (intervalId) return;
    if (remaining <= 0) remaining = DEFAULT_SECONDS;
    timerCard.classList.add("is-running");
    startBtn.disabled = true;
    stopBtn.disabled = false;

    intervalId = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        remaining = 0;
        render();
        stop();
        display.textContent = "Done!";
        return;
      }
      render();
    }, 1000);
  }

  function stop() {
    clearInterval(intervalId);
    intervalId = null;
    timerCard.classList.remove("is-running");
    startBtn.disabled = false;
    stopBtn.disabled = true;
  }

  function reset() {
    stop();
    remaining = DEFAULT_SECONDS;
    render();
  }

  startBtn.addEventListener("click", start);
  stopBtn.addEventListener("click", stop);
  resetBtn.addEventListener("click", reset);

  stopBtn.disabled = true;
  render();
}

/* ==========================================================================
   Tasks (Challenge: Prevent duplicate tasks)
   ========================================================================== */
function initTasks() {
  const form = document.getElementById("taskForm");
  const input = document.getElementById("taskInput");
  const list = document.getElementById("taskList");
  const emptyNote = document.getElementById("taskEmpty");
  const warning = document.getElementById("taskWarning");

  let tasks = loadTasks();
  render();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;

    const isDuplicate = tasks.some((t) => t.text.toLowerCase() === text.toLowerCase());
    if (isDuplicate) {
      warning.classList.remove("hidden");
      return;
    }
    warning.classList.add("hidden");

    tasks.push({ id: makeId(), text, done: false });
    input.value = "";
    saveTasks();
    render();
  });

  input.addEventListener("input", () => warning.classList.add("hidden"));

  function render() {
    list.innerHTML = "";
    emptyNote.classList.toggle("hidden", tasks.length > 0);

    tasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = "task-item" + (task.done ? " done" : "");
      li.dataset.id = task.id;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = task.done;
      checkbox.addEventListener("change", () => {
        task.done = checkbox.checked;
        saveTasks();
        li.classList.toggle("done", task.done);
      });

      const textSpan = document.createElement("span");
      textSpan.className = "task-text";
      textSpan.textContent = task.text;

      const actions = document.createElement("div");
      actions.className = "task-actions";

      const editBtn = iconButton("edit", "Edit task");
      editBtn.addEventListener("click", () => startEdit(task, li, textSpan));

      const deleteBtn = iconButton("delete", "Delete task");
      deleteBtn.classList.add("delete");
      deleteBtn.addEventListener("click", () => {
        tasks = tasks.filter((t) => t.id !== task.id);
        saveTasks();
        render();
      });

      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);

      li.appendChild(checkbox);
      li.appendChild(textSpan);
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  function startEdit(task, li, textSpan) {
    const editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "task-edit-input";
    editInput.maxLength = 120;
    editInput.value = task.text;

    li.replaceChild(editInput, textSpan);
    editInput.focus();
    editInput.select();

    function commit() {
      const newText = editInput.value.trim();
      if (!newText) {
        render();
        return;
      }
      const duplicate = tasks.some(
        (t) => t.id !== task.id && t.text.toLowerCase() === newText.toLowerCase()
      );
      if (duplicate) {
        editInput.style.borderColor = "var(--danger)";
        return;
      }
      task.text = newText;
      saveTasks();
      render();
    }

    editInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") commit();
      if (e.key === "Escape") render();
    });
    editInput.addEventListener("blur", commit);
  }

  function saveTasks() {
    localStorage.setItem(STORAGE.tasks, JSON.stringify(tasks));
  }

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE.tasks);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}

/* ==========================================================================
   Quick links
   ========================================================================== */
function initLinks() {
  const form = document.getElementById("linkForm");
  const nameInput = document.getElementById("linkName");
  const urlInput = document.getElementById("linkUrl");
  const list = document.getElementById("linkList");
  const emptyNote = document.getElementById("linkEmpty");

  let links = loadLinks();
  render();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    let url = urlInput.value.trim();
    if (!name || !url) return;

    if (!/^https?:\/\//i.test(url)) {
      url = "https://" + url;
    }

    links.push({ id: makeId(), name, url });
    nameInput.value = "";
    urlInput.value = "";
    saveLinks();
    render();
  });

  function render() {
    list.innerHTML = "";
    emptyNote.classList.toggle("hidden", links.length > 0);

    links.forEach((link) => {
      const chip = document.createElement("a");
      chip.className = "link-chip";
      chip.href = link.url;
      chip.target = "_blank";
      chip.rel = "noopener noreferrer";
      chip.textContent = link.name;

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "remove";
      removeBtn.textContent = "×";
      removeBtn.setAttribute("aria-label", `Remove ${link.name}`);
      removeBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        links = links.filter((l) => l.id !== link.id);
        saveLinks();
        render();
      });

      chip.appendChild(removeBtn);
      list.appendChild(chip);
    });
  }

  function saveLinks() {
    localStorage.setItem(STORAGE.links, JSON.stringify(links));
  }

  function loadLinks() {
    try {
      const raw = localStorage.getItem(STORAGE.links);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}

/* ==========================================================================
   Shared helpers
   ========================================================================== */
function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function iconButton(kind, label) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "icon-btn";
  btn.title = label;
  btn.setAttribute("aria-label", label);

  const icons = {
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4L20 8l-4-4L4 16v4z"/><path d="M13 5l4 4"/></svg>',
    delete: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 7h14M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M7 7l1 13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1l1-13"/></svg>',
  };
  btn.innerHTML = icons[kind] || "";
  return btn;
}

/* ==========================================================================
   Init
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initGreeting();
  initTimer();
  initTasks();
  initLinks();
});
