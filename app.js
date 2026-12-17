'use strict';

/* مهامي — منظّم مهام بسيط. البيانات بتتخزن محليًا على جهازك (localStorage) */

const STORAGE_KEY = 'mahami.tasks.v1';

let tasks = [];
let filter = 'all'; // 'all' | 'active' | 'done'

const $ = (id) => document.getElementById(id);
const els = {
  form: $('task-form'),
  input: $('task-input'),
  list: $('task-list'),
  filters: document.querySelectorAll('.filter-btn'),
  progress: $('progress'),
  progressText: $('progress-text'),
  statsTotal: $('stats-total'),
  statsDone: $('stats-done'),
  clearBtn: $('clear-done'),
  empty: $('empty-state'),
  celebrate: $('celebrate'),
};

/* ---------- تخزين ---------- */

function loadTasks() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(parsed)) tasks = parsed.filter((t) => t && typeof t.text === 'string');
  } catch (err) {
    tasks = [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (err) {
    /* لو التخزين مقفول، بنشتغل في الذاكرة بس */
  }
}

/* ---------- عمليات ---------- */

function uid() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function addTask(text) {
  text = (text || '').trim();
  if (!text) return;
  tasks.unshift({ id: uid(), text: text, done: false, createdAt: Date.now() });
  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  task.done = !task.done;
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  render();
}

function editTask(id, newText) {
  newText = (newText || '').trim();
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return;
  if (newText) tasks[idx].text = newText;
  else tasks.splice(idx, 1); /* لو مسح النص كله، نمسح المهمة */
  saveTasks();
  render();
}

function clearDone() {
  tasks = tasks.filter((t) => !t.done);
  saveTasks();
  render();
}

/* ---------- بناء الواجهة ---------- */

function visibleTasks() {
  if (filter === 'active') return tasks.filter((t) => !t.done);
  if (filter === 'done') return tasks.filter((t) => t.done);
  return tasks;
}

function formatDate(ts) {
  try {
    return new Date(ts).toLocaleString('ar-EG', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (err) {
    return '';
  }
}

function buildRow(task) {
  const li = document.createElement('li');
  li.className = 'task' + (task.done ? ' done' : '');
  li.dataset.id = task.id;

  const check = document.createElement('button');
  check.type = 'button';
  check.className = 'check';
  check.setAttribute('aria-label', task.done ? 'ارجع المهمة للمستحقة' : 'خلّصت المهمة');
  if (task.done) check.textContent = '✓';
  check.addEventListener('click', () => toggleTask(task.id));

  const main = document.createElement('div');
  main.className = 'task-main';

  const text = document.createElement('span');
  text.className = 'task-text';
  text.textContent = task.text;
  text.title = 'دوس مرتين للتعديل';
  text.addEventListener('dblclick', () => startEdit(text, task));

  const date = document.createElement('span');
  date.className = 'task-date';
  date.textContent = formatDate(task.createdAt);

  main.append(text, date);

  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'delete';
  del.setAttribute('aria-label', 'امسح المهمة');
  del.textContent = '×';
  del.addEventListener('click', () => deleteTask(task.id));

  li.append(check, main, del);
  return li;
}

function startEdit(span, task) {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'edit-input';
  input.maxLength = 200;
  input.value = task.text;

  span.replaceWith(input);
  input.focus();
  try {
    input.setSelectionRange(input.value.length, input.value.length);
  } catch (err) {
    /* مش مشكلة لو مش متاح */
  }

  let closed = false;
  const close = (save) => {
    if (closed) return;
    closed = true;
    if (save) editTask(task.id, input.value);
    else render();
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') close(true);
    else if (e.key === 'Escape') close(false);
  });
  input.addEventListener('blur', () => close(true));
}

function render() {
  const vis = visibleTasks();

  els.list.innerHTML = '';
  vis.forEach((task) => els.list.appendChild(buildRow(task)));

  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const allDone = total > 0 && done === total;

  els.progress.style.width = pct + '%';
  els.progressText.textContent = pct + '%';
  els.statsTotal.textContent = total;
  els.statsDone.textContent = done;

  els.celebrate.style.display = allDone ? 'block' : 'none';
  els.empty.style.display = vis.length === 0 && !allDone ? 'block' : 'none';

  els.filters.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });
}

/* ---------- الأحداث ---------- */

els.form.addEventListener('submit', (e) => {
  e.preventDefault();
  addTask(els.input.value);
  els.input.value = '';
  els.input.focus();
});

els.filters.forEach((btn) => {
  btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    render();
  });
});

els.clearBtn.addEventListener('click', clearDone);

/* ---------- البداية ---------- */

loadTasks();
render();
