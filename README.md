# Worklist Task Management API

A FastAPI-based task management API with workflow automation, status transitions, and audit history.

## Features

- **Task Management**: Create, read, update, and delete tasks
- **Workflow Automation**: Status transitions with validation rules
- **Audit History**: Track all changes to tasks
- **User Management**: Manage users with role-based access
- **Dashboard**: View statistics and recent activity

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

3. Access the API at `http://localhost:8000/api/v1`

### Docker

1. Build the image:
```bash
docker build -t worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filtering and pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get a task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task
- `POST /api/v1/tasks/{task_id}/transition` - Transition task status
- `GET /api/v1/tasks/{task_id}/history` - Get task audit history

### Users
- `GET /api/v1/users` - List all users
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{user_id}` - Get a user by ID
- `PUT /api/v1/users/{user_id}` - Update a user
- `DELETE /api/v1/users/{user_id}` - Delete a user

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity feed

## Status Transition Rules

| From Status | Allowed Transitions |
|-------------|---------------------|
| created | backlog, in_progress, cancelled |
| backlog | in_progress, cancelled |
| in_progress | in_review, blocked, completed, cancelled |
| in_review | in_progress, completed, cancelled |
| blocked | in_progress, cancelled |
| completed | archived |
| archived | (terminal) |
| cancelled | (terminal) |

## Task Priorities

- `low`
- `medium` (default)
- `high`
- `critical`

## User Roles

- `admin`
- `manager`
- `member` (default)

## API Documentation

Access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`