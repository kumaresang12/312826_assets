# Task Management API

A REST API for task CRUD operations built with FastAPI and in-memory storage.

## Features

- Task management with CRUD operations
- Project management
- User management
- Comments and attachments
- Task history and audit trail
- Saved task views
- Dashboard statistics
- Filtering, sorting, and pagination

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

The API will be available at `http://localhost:8000`

### Using Docker

1. Build the image:
```bash
docker build -t task-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 task-management-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Soft delete a task
- `PATCH /api/v1/tasks/bulk` - Bulk update tasks
- `POST /api/v1/tasks/{id}/assign` - Assign task to user
- `POST /api/v1/tasks/{id}/unassign` - Unassign task
- `POST /api/v1/tasks/{id}/status` - Update task status
- `GET /api/v1/tasks/{id}/history` - Get task audit trail
- `GET /api/v1/tasks/{id}/comments` - List task comments
- `POST /api/v1/tasks/{id}/comments` - Add comment to task
- `GET /api/v1/tasks/{id}/attachments` - List task attachments
- `POST /api/v1/tasks/{id}/attachments` - Upload attachment

### Comments
- `PUT /api/v1/comments/{id}` - Update a comment
- `DELETE /api/v1/comments/{id}` - Delete a comment

### Attachments
- `DELETE /api/v1/attachments/{id}` - Delete an attachment

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{id}` - Get project details
- `PUT /api/v1/projects/{id}` - Update a project
- `DELETE /api/v1/projects/{id}` - Soft delete a project

### Users
- `GET /api/v1/users` - List all users
- `GET /api/v1/users/{id}` - Get user details

### Tags
- `GET /api/v1/tags` - List all tags
- `POST /api/v1/tags` - Create a new tag
- `DELETE /api/v1/tags/{id}` - Delete a tag

### Task Views
- `GET /api/v1/task-views` - List saved task views
- `POST /api/v1/task-views` - Create a saved task view
- `PUT /api/v1/task-views/{id}` - Update a saved task view
- `DELETE /api/v1/task-views/{id}` - Delete a saved task view

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/my-tasks` - Get tasks assigned to current user
- `GET /api/v1/dashboard/overdue-tasks` - Get overdue tasks
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

## Task Status Workflow

Valid status transitions:
- `DRAFT` → `OPEN`, `CANCELLED`
- `OPEN` → `IN_PROGRESS`, `CANCELLED`
- `IN_PROGRESS` → `COMPLETED`, `CANCELLED`
- `COMPLETED` → (no transitions)
- `CANCELLED` → (no transitions)

## Sample Data

The API comes pre-seeded with sample data including:
- 5 users (Admin, Manager, and Members)
- 3 projects
- 5 tags
- 5 tasks with various statuses
- Comments and task history

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |