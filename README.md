# Taskify

A full-stack task manager. Create, view, update, and delete daily tasks through
a simple web interface, backed by a small Express API.

## Tech stack

- **Frontend:** HTML, CSS, vanilla JavaScript (`public/`)
- **Backend:** Node.js + Express (`server.js`)
- **Database:** A JSON file (`data/tasks.json`) acting as lightweight storage —
  easy to swap for SQLite/MongoDB/Postgres later (see "Upgrading the database" below)

## Features

- Add tasks with a title, optional description, due date, and status
  (Pending / In progress / Completed)
- View all tasks, filter by status
- Edit any task in a modal
- Mark tasks complete/incomplete with one click
- Delete tasks (with confirmation)
- Server-side **and** client-side validation (title required, valid dates, valid status)

## Getting started

### 1. Install dependencies

```bash
cd taskify
npm install
```

This installs Express (the only dependency).

### 2. Run the server

```bash
npm start
```

You should see:

```
Taskify server running at http://localhost:3000
```

### 3. Open the app

Go to **http://localhost:3000** in your browser.

## Project structure

```
taskify/
├── server.js          # Express server + REST API (CRUD)
├── package.json
├── data/
│   └── tasks.json      # Task "database" (auto-updated as you use the app)
└── public/
    ├── index.html       # Page structure
    ├── style.css        # Styling
    └── script.js         # Frontend logic (calls the API)
```

## API reference

| Method | Endpoint            | Description                          |
|--------|---------------------|--------------------------------------|
| GET    | `/api/tasks`        | List all tasks (optional `?status=`) |
| GET    | `/api/tasks/:id`    | Get a single task                    |
| POST   | `/api/tasks`        | Create a task                        |
| PUT    | `/api/tasks/:id`    | Update a task (any fields)           |
| DELETE | `/api/tasks/:id`    | Delete a task                        |

### Task object shape

```json
{
  "id": "lx9z3k2a",
  "title": "Write project proposal",
  "description": "Draft and send to manager for review",
  "dueDate": "2026-06-20",
  "status": "pending",
  "createdAt": "2026-06-14T10:00:00.000Z",
  "updatedAt": "2026-06-14T10:00:00.000Z"
}
```

### Validation rules

- `title` is required, non-empty, and 120 characters or fewer
- `dueDate`, if provided, must be a valid date
- `status` must be one of: `pending`, `in-progress`, `completed`

Invalid requests return `400` with a JSON body: `{ "errors": ["..."] }`.

## Upgrading the database

The JSON file (`data/tasks.json`) is great for getting started without any setup.
To move to a real database later:

1. Replace `readTasks()` / `writeTasks()` in `server.js` with calls to your
   database client (e.g. `better-sqlite3`, `pg`, or `mongoose`).
2. Keep the route handlers and validation logic — they don't need to change.
3. Update `package.json` dependencies accordingly and run `npm install`.

## Deploying

- **Backend:** any Node host (Render, Railway, Fly.io, etc.) — just run `npm install && npm start`.
- **Frontend:** already served by Express from `public/`, so no separate
  frontend deploy is needed — one deploy covers both.
