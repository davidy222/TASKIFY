// script.js — Taskify frontend logic
// Talks to the /api/tasks REST endpoints (Express backend).

const API_URL = '/api/tasks';

const taskForm = document.getElementById('taskForm');
const formErrors = document.getElementById('formErrors');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const filterButtons = document.querySelectorAll('.filter-btn');
const dateStamp = document.getElementById('dateStamp');
const toast = document.getElementById('toast');

const editModal = document.getElementById('editModal');
const editForm = document.getElementById('editForm');
const editFormErrors = document.getElementById('editFormErrors');
const cancelEdit = document.getElementById('cancelEdit');

let allTasks = [];
let currentFilter = 'all';

// ---------- Init ----------
document.addEventListener('DOMContentLoaded', () => {
  setDateStamp();
  loadTasks();
});

function setDateStamp() {
  const now = new Date();
  dateStamp.textContent = now.toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// ---------- API helpers ----------
async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  let data = null;
  try {
    data = await res.json();
  } catch (_) {
    /* no body */
  }

  if (!res.ok) {
    const error = new Error('Request failed');
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

// ---------- Load & render ----------
async function loadTasks() {
  try {
    allTasks = await apiRequest(API_URL);
    renderTasks();
  } catch (err) {
    showToast('Could not load tasks. Is the server running?');
    console.error(err);
  }
}

function renderTasks() {
  const filtered = currentFilter === 'all'
    ? allTasks
    : allTasks.filter((t) => t.status === currentFilter);

  taskList.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.hidden = false;
    return;
  }
  emptyState.hidden = true;

  // Sort: incomplete first, then by due date (soonest first), undated last
  const sorted = [...filtered].sort((a, b) => {
    if (a.status === 'completed' && b.status !== 'completed') return 1;
    if (a.status !== 'completed' && b.status === 'completed') return -1;

    if (a.dueDate && b.dueDate) return new Date(a.dueDate) - new Date(b.dueDate);
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return 0;
  });

  sorted.forEach((task) => taskList.appendChild(renderTaskCard(task)));
}

function renderTaskCard(task) {
  const wrapper = document.createElement('div');
  wrapper.className = `task status-${task.status}`;
  wrapper.dataset.id = task.id;

  const statusLabel = {
    pending: 'Pending',
    'in-progress': 'In progress',
    completed: 'Completed',
  }[task.status] || task.status;

  const dueLabel = task.dueDate
    ? `Due ${formatDate(task.dueDate)}`
    : 'No due date';

  wrapper.innerHTML = `
    <div class="task-main">
      <div class="task-top">
        <h3 class="task-title"></h3>
        <span class="badge">${statusLabel}</span>
      </div>
      ${task.description ? `<p class="task-desc"></p>` : ''}
      <div class="task-meta">
        <span>${dueLabel}</span>
      </div>
    </div>
    <div class="task-stub">
      <button class="stub-btn complete-btn ${task.status === 'completed' ? 'is-done' : ''}" title="${task.status === 'completed' ? 'Mark as pending' : 'Mark as complete'}" aria-label="Toggle complete">
        ${task.status === 'completed' ? '✓' : '○'}
      </button>
      <button class="stub-btn edit-btn" title="Edit task" aria-label="Edit task">✎</button>
      <button class="stub-btn delete-btn" title="Delete task" aria-label="Delete task">🗑</button>
    </div>
  `;

  // Use textContent for user-provided text to avoid HTML injection
  wrapper.querySelector('.task-title').textContent = task.title;
  if (task.description) {
    wrapper.querySelector('.task-desc').textContent = task.description;
  }

  wrapper.querySelector('.complete-btn').addEventListener('click', () => toggleComplete(task));
  wrapper.querySelector('.edit-btn').addEventListener('click', () => openEditModal(task));
  wrapper.querySelector('.delete-btn').addEventListener('click', () => deleteTask(task));

  return wrapper;
}

function formatDate(isoDate) {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

// ---------- Create ----------
taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors(formErrors);

  const payload = {
    title: document.getElementById('title').value,
    description: document.getElementById('description').value,
    dueDate: document.getElementById('dueDate').value || null,
    status: document.getElementById('status').value,
  };

  const clientErrors = validateClientSide(payload);
  if (clientErrors.length) {
    showErrors(formErrors, clientErrors);
    return;
  }

  try {
    const newTask = await apiRequest(API_URL, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    allTasks.push(newTask);
    renderTasks();
    taskForm.reset();
    document.getElementById('status').value = 'pending';
    showToast('Task added.');
  } catch (err) {
    showErrors(formErrors, err.data?.errors || ['Something went wrong. Please try again.']);
  }
});

// ---------- Update (toggle complete) ----------
async function toggleComplete(task) {
  const newStatus = task.status === 'completed' ? 'pending' : 'completed';
  try {
    const updated = await apiRequest(`${API_URL}/${task.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: newStatus }),
    });
    const idx = allTasks.findIndex((t) => t.id === task.id);
    allTasks[idx] = updated;
    renderTasks();
  } catch (err) {
    showToast('Could not update task.');
  }
}

// ---------- Update (edit modal) ----------
function openEditModal(task) {
  document.getElementById('editId').value = task.id;
  document.getElementById('editTitle').value = task.title;
  document.getElementById('editDescription').value = task.description || '';
  document.getElementById('editDueDate').value = task.dueDate ? task.dueDate.slice(0, 10) : '';
  document.getElementById('editStatus').value = task.status;
  clearErrors(editFormErrors);
  editModal.hidden = false;
}

cancelEdit.addEventListener('click', () => {
  editModal.hidden = true;
});

editModal.addEventListener('click', (e) => {
  if (e.target === editModal) editModal.hidden = true;
});

editForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors(editFormErrors);

  const id = document.getElementById('editId').value;
  const payload = {
    title: document.getElementById('editTitle').value,
    description: document.getElementById('editDescription').value,
    dueDate: document.getElementById('editDueDate').value || null,
    status: document.getElementById('editStatus').value,
  };

  const clientErrors = validateClientSide(payload);
  if (clientErrors.length) {
    showErrors(editFormErrors, clientErrors);
    return;
  }

  try {
    const updated = await apiRequest(`${API_URL}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const idx = allTasks.findIndex((t) => t.id === id);
    allTasks[idx] = updated;
    renderTasks();
    editModal.hidden = true;
    showToast('Task updated.');
  } catch (err) {
    showErrors(editFormErrors, err.data?.errors || ['Something went wrong. Please try again.']);
  }
});

// ---------- Delete ----------
async function deleteTask(task) {
  if (!confirm(`Delete "${task.title}"? This can't be undone.`)) return;

  try {
    await apiRequest(`${API_URL}/${task.id}`, { method: 'DELETE' });
    allTasks = allTasks.filter((t) => t.id !== task.id);
    renderTasks();
    showToast('Task deleted.');
  } catch (err) {
    showToast('Could not delete task.');
  }
}

// ---------- Filters ----------
filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

// ---------- Validation (client-side, mirrors server) ----------
function validateClientSide({ title, dueDate, status }) {
  const errors = [];

  if (!title || !title.trim()) {
    errors.push('Title is required and cannot be empty.');
  } else if (title.trim().length > 120) {
    errors.push('Title must be 120 characters or fewer.');
  }

  if (dueDate) {
    const parsed = new Date(dueDate);
    if (Number.isNaN(parsed.getTime())) {
      errors.push('Due date is not a valid date.');
    }
  }

  if (status && !['pending', 'in-progress', 'completed'].includes(status)) {
    errors.push('Status is invalid.');
  }

  return errors;
}

// ---------- UI helpers ----------
function showErrors(container, errors) {
  container.innerHTML = `<ul>${errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>`;
  container.hidden = false;
}

function clearErrors(container) {
  container.innerHTML = '';
  container.hidden = true;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

let toastTimer = null;
function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 2500);
}
