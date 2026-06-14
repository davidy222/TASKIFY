// server.js
// Taskify backend: Express server + JSON-file "database"
// Provides a REST API for Create, Read, Update, Delete operations on tasks.

const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'tasks.json');

const VALID_STATUSES = ['pending', 'in-progress', 'completed'];

// ---------- Middleware ----------
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Helpers (read/write the JSON "database") ----------
function readTasks() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return raw.trim() ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Error reading tasks file:', err);
    return [];
  }
}

function writeTasks(tasks) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2), 'utf-8');
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------- Validation ----------
function validateTask(body, { partial = false } = {}) {
  const errors = [];
  const { title, description, dueDate, status } = body;

  if (!partial || title !== undefined) {
    if (!title || typeof title !== 'string' || !title.trim()) {
      errors.push('Title is required and cannot be empty.');
    } else if (title.trim().length > 120) {
      errors.push('Title must be 120 characters or fewer.');
    }
  }

  if (description !== undefined && typeof description !== 'string') {
    errors.push('Description must be text.');
  }

  if (dueDate !== undefined && dueDate !== '' && dueDate !== null) {
    const parsed = new Date(dueDate);
    if (Number.isNaN(parsed.getTime())) {
      errors.push('Due date is not a valid date.');
    }
  }

  if (status !== undefined) {
    if (!VALID_STATUSES.includes(status)) {
      errors.push(`Status must be one of: ${VALID_STATUSES.join(', ')}.`);
    }
  }

  return errors;
}

// ---------- Routes ----------

// GET /api/tasks - list all tasks (optionally filter by status via ?status=)
app.get('/api/tasks', (req, res) => {
  const tasks = readTasks();
  const { status } = req.query;

  if (status) {
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Invalid status filter. Use one of: ${VALID_STATUSES.join(', ')}.` });
    }
    return res.json(tasks.filter((t) => t.status === status));
  }

  res.json(tasks);
});

// GET /api/tasks/:id - get a single task
app.get('/api/tasks/:id', (req, res) => {
  const tasks = readTasks();
  const task = tasks.find((t) => t.id === req.params.id);

  if (!task) {
    return res.status(404).json({ error: 'Task not found.' });
  }

  res.json(task);
});

// POST /api/tasks - create a new task
app.post('/api/tasks', (req, res) => {
  const errors = validateTask(req.body);
  if (errors.length) {
    return res.status(400).json({ errors });
  }

  const tasks = readTasks();
  const now = new Date().toISOString();

  const newTask = {
    id: generateId(),
    title: req.body.title.trim(),
    description: (req.body.description || '').trim(),
    dueDate: req.body.dueDate || null,
    status: req.body.status || 'pending',
    createdAt: now,
    updatedAt: now,
  };

  tasks.push(newTask);
  writeTasks(tasks);

  res.status(201).json(newTask);
});

// PUT /api/tasks/:id - update an existing task
app.put('/api/tasks/:id', (req, res) => {
  const tasks = readTasks();
  const index = tasks.findIndex((t) => t.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Task not found.' });
  }

  const errors = validateTask(req.body, { partial: true });
  if (errors.length) {
    return res.status(400).json({ errors });
  }

  const existing = tasks[index];
  const updated = {
    ...existing,
    ...('title' in req.body ? { title: req.body.title.trim() } : {}),
    ...('description' in req.body ? { description: (req.body.description || '').trim() } : {}),
    ...('dueDate' in req.body ? { dueDate: req.body.dueDate || null } : {}),
    ...('status' in req.body ? { status: req.body.status } : {}),
    updatedAt: new Date().toISOString(),
  };

  tasks[index] = updated;
  writeTasks(tasks);

  res.json(updated);
});

// DELETE /api/tasks/:id - delete a task
app.delete('/api/tasks/:id', (req, res) => {
  const tasks = readTasks();
  const index = tasks.findIndex((t) => t.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Task not found.' });
  }

  const [removed] = tasks.splice(index, 1);
  writeTasks(tasks);

  res.json({ message: 'Task deleted.', task: removed });
});

// ---------- Fallback ----------
// Serve the frontend for any non-API route (handy for direct refreshes)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Taskify server running at http://localhost:${PORT}`);
});
