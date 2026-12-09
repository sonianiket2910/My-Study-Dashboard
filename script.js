const STORAGE_KEY = "studyDashboardData";

let data = loadData();
let editingTaskId = null;
let editingNoteId = null;
let currentFilter = "all";


function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.tasks && saved.notes && saved.goals) return saved;
  } catch (err) {
    console.log("could not read saved data", err);
  }
  return { tasks: [], notes: [], goals: [] };
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function todayStr() {
  // en-CA gives yyyy-mm-dd in local time
  return new Date().toLocaleDateString("en-CA");
}

function makeId() {
  return Date.now().toString(36) + Math.floor(Math.random() * 1000);
}


function esc(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(d) {
  if (!d) return "No deadline";
  const parts = d.split("-");
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return parts[2] + " " + months[parseInt(parts[1]) - 1] + " " + parts[0];
}

function isOverdue(task) {
  return !task.done && task.due && task.due < todayStr();
}


const taskForm = document.getElementById("taskForm");
const taskTitle = document.getElementById("taskTitle");
const taskSubject = document.getElementById("taskSubject");
const taskDue = document.getElementById("taskDue");
const taskPriority = document.getElementById("taskPriority");
const taskBtn = document.getElementById("taskBtn");
const taskCancel = document.getElementById("taskCancel");
const taskList = document.getElementById("taskList");
const searchBox = document.getElementById("searchBox");
const filterBox = document.getElementById("filters");

const goalForm = document.getElementById("goalForm");
const goalInput = document.getElementById("goalInput");
const goalList = document.getElementById("goalList");

const deadlineList = document.getElementById("deadlineList");

const noteForm = document.getElementById("noteForm");
const noteTitle = document.getElementById("noteTitle");
const noteBody = document.getElementById("noteBody");
const noteBtn = document.getElementById("noteBtn");
const noteCancel = document.getElementById("noteCancel");
const noteList = document.getElementById("noteList");


taskForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const title = taskTitle.value.trim();
  if (title === "") return;

  if (editingTaskId) {
    // update existing task
    const t = data.tasks.find(x => x.id === editingTaskId);
    t.title = title;
    t.subject = taskSubject.value.trim();
    t.due = taskDue.value;
    t.priority = taskPriority.value;
  } else {
    data.tasks.push({
      id: makeId(),
      title: title,
      subject: taskSubject.value.trim(),
      due: taskDue.value,
      priority: taskPriority.value,
      done: false
    });
  }

  saveData();
  resetTaskForm();
  renderAll();
});

function resetTaskForm() {
  editingTaskId = null;
  taskForm.reset();
  taskPriority.value = "medium";
  taskBtn.textContent = "Add task";
  taskCancel.classList.add("hidden");
}

taskCancel.addEventListener("click", resetTaskForm);

function toggleTask(id) {
  const t = data.tasks.find(x => x.id === id);
  t.done = !t.done;
  saveData();
  renderAll();
}

function editTask(id) {
  const t = data.tasks.find(x => x.id === id);
  editingTaskId = id;
  taskTitle.value = t.title;
  taskSubject.value = t.subject;
  taskDue.value = t.due;
  taskPriority.value = t.priority;
  taskBtn.textContent = "Update task";
  taskCancel.classList.remove("hidden");
  taskTitle.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteTask(id) {
  if (!confirm("Delete this task?")) return;
  data.tasks = data.tasks.filter(x => x.id !== id);
  if (editingTaskId === id) resetTaskForm();
  saveData();
  renderAll();
}


searchBox.addEventListener("input", renderTasks);

filterBox.addEventListener("click", function (e) {
  if (e.target.tagName !== "BUTTON") return;
  currentFilter = e.target.dataset.f;
  const buttons = filterBox.querySelectorAll("button");
  buttons.forEach(b => b.classList.remove("active"));
  e.target.classList.add("active");
  renderTasks();
});

function getVisibleTasks() {
  const q = searchBox.value.trim().toLowerCase();

  let list = data.tasks.filter(function (t) {
    // filter part
    if (currentFilter === "pending" && t.done) return false;
    if (currentFilter === "completed" && !t.done) return false;
    if (currentFilter === "overdue" && !isOverdue(t)) return false;
    // search part (title or subject)
    if (q && !(t.title.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q))) return false;
    return true;
  });

 
  list.sort(function (a, b) {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (a.due && b.due) return a.due.localeCompare(b.due);
    if (a.due) return -1;
    if (b.due) return 1;
    return 0;
  });
  return list;
}

function renderTasks() {
  const list = getVisibleTasks();
  let html = "";

  if (list.length === 0) {
    html = '<li class="empty">No tasks found. Add one above!</li>';
  }

  list.forEach(function (t) {
    const late = isOverdue(t);
    html += '<li class="' + (t.done ? "done" : "") + '">' +
      '<input type="checkbox" ' + (t.done ? "checked" : "") + ' onchange="toggleTask(\'' + t.id + '\')">' +
      '<div class="info"><b>' + esc(t.title) + '</b>' +
      '<span class="meta"><span class="tag ' + t.priority + '">' + t.priority + '</span>' +
      (t.subject ? esc(t.subject) + " | " : "") +
      '<span class="' + (late ? "overdue-text" : "") + '">' + formatDate(t.due) + (late ? " (overdue)" : "") + '</span></span></div>' +
      '<div class="actions">' +
      '<button class="small" onclick="editTask(\'' + t.id + '\')">Edit</button>' +
      '<button class="small del" onclick="deleteTask(\'' + t.id + '\')">Delete</button>' +
      '</div></li>';
  });

  taskList.innerHTML = html;
}


function renderStats() {
  const total = data.tasks.length;
  const done = data.tasks.filter(t => t.done).length;
  const pending = total - done;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  document.getElementById("statTotal").textContent = total;
  document.getElementById("statDone").textContent = done;
  document.getElementById("statPending").textContent = pending;
  document.getElementById("statPercent").textContent = percent + "%";
  document.getElementById("barFill").style.width = percent + "%";
}


function renderDeadlines() {
  // only pending tasks that have a date, nearest first, show 5
  const upcoming = data.tasks
    .filter(t => !t.done && t.due)
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 5);

  let html = "";
  if (upcoming.length === 0) {
    html = '<li class="empty">No deadlines coming up.</li>';
  }

  upcoming.forEach(function (t) {
    const diff = Math.round((new Date(t.due) - new Date(todayStr())) / 86400000);
    let when;
    if (diff < 0) when = Math.abs(diff) + " day(s) overdue";
    else if (diff === 0) when = "Due today";
    else if (diff === 1) when = "Due tomorrow";
    else when = "In " + diff + " days";

    html += '<li><div class="info"><b>' + esc(t.title) + '</b>' +
      '<span class="meta ' + (diff < 0 ? "overdue-text" : "") + '">' + when + ' (' + formatDate(t.due) + ')</span></div></li>';
  });

  deadlineList.innerHTML = html;
}



goalForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const text = goalInput.value.trim();
  if (text === "") return;
  data.goals.push({ id: makeId(), text: text, done: false, date: todayStr() });
  goalInput.value = "";
  saveData();
  renderGoals();
});

function toggleGoal(id) {
  const g = data.goals.find(x => x.id === id);
  g.done = !g.done;
  saveData();
  renderGoals();
}

function editGoal(id) {
  const g = data.goals.find(x => x.id === id);
  const newText = prompt("Edit goal:", g.text);
  if (newText === null || newText.trim() === "") return;
  g.text = newText.trim();
  saveData();
  renderGoals();
}

function deleteGoal(id) {
  data.goals = data.goals.filter(x => x.id !== id);
  saveData();
  renderGoals();
}

function renderGoals() {
  const todays = data.goals.filter(g => g.date === todayStr());
  const doneCount = todays.filter(g => g.done).length;
  document.getElementById("goalCount").textContent = todays.length ? "(" + doneCount + "/" + todays.length + " done)" : "";

  let html = "";
  if (todays.length === 0) {
    html = '<li class="empty">No goals for today yet.</li>';
  }

  todays.forEach(function (g) {
    html += '<li class="' + (g.done ? "done" : "") + '">' +
      '<input type="checkbox" ' + (g.done ? "checked" : "") + ' onchange="toggleGoal(\'' + g.id + '\')">' +
      '<div class="info"><b>' + esc(g.text) + '</b></div>' +
      '<div class="actions">' +
      '<button class="small" onclick="editGoal(\'' + g.id + '\')">Edit</button>' +
      '<button class="small del" onclick="deleteGoal(\'' + g.id + '\')">X</button>' +
      '</div></li>';
  });

  goalList.innerHTML = html;
}


noteForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const title = noteTitle.value.trim();
  if (title === "") return;

  if (editingNoteId) {
    const n = data.notes.find(x => x.id === editingNoteId);
    n.title = title;
    n.body = noteBody.value.trim();
  } else {
    data.notes.unshift({ id: makeId(), title: title, body: noteBody.value.trim() });
  }

  saveData();
  resetNoteForm();
  renderNotes();
});

function resetNoteForm() {
  editingNoteId = null;
  noteForm.reset();
  noteBtn.textContent = "Save note";
  noteCancel.classList.add("hidden");
}

noteCancel.addEventListener("click", resetNoteForm);

function editNote(id) {
  const n = data.notes.find(x => x.id === id);
  editingNoteId = id;
  noteTitle.value = n.title;
  noteBody.value = n.body;
  noteBtn.textContent = "Update note";
  noteCancel.classList.remove("hidden");
  noteTitle.focus();
}

function deleteNote(id) {
  if (!confirm("Delete this note?")) return;
  data.notes = data.notes.filter(x => x.id !== id);
  if (editingNoteId === id) resetNoteForm();
  saveData();
  renderNotes();
}

function renderNotes() {
  let html = "";
  if (data.notes.length === 0) {
    html = '<li class="empty">No notes yet.</li>';
  }

  data.notes.forEach(function (n) {
    html += '<li><div class="info"><b>' + esc(n.title) + '</b>' +
      (n.body ? '<div class="note-body">' + esc(n.body) + '</div>' : "") + '</div>' +
      '<div class="actions">' +
      '<button class="small" onclick="editNote(\'' + n.id + '\')">Edit</button>' +
      '<button class="small del" onclick="deleteNote(\'' + n.id + '\')">X</button>' +
      '</div></li>';
  });

  noteList.innerHTML = html;
}


function renderAll() {
  renderTasks();
  renderStats();
  renderDeadlines();
  renderGoals();
  renderNotes();
}

document.getElementById("todayText").textContent =
  new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

renderAll();
