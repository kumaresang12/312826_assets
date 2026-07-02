# Task & Project Management API

API for managing tasks and projects with full CRUD operations.

## Features

- **Projects**: Create, read, update, delete projects with status tracking
- **Tasks**: Full task management with priorities, statuses, and due dates
- **Dashboard**: Real-time statistics and overview
- **Relationships**: Tasks can be associated with projects
- **Filtering & Search**: Comprehensive filtering, sorting, and pagination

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

### Docker

1. Build the image:
```bash
docker build -t task-project-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 task-project-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Projects
- `GET /api/v1/projects` - List all projects (with filtering, sorting, pagination)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project
- `GET /api/v1/projects/{project_id}/tasks` - List tasks for a project

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Models

### Project
- `id`: UUID (auto-generated)
- `name`: String (required, max 200 chars)
- `description`: String (optional, max 2000 chars)
- `status`: Enum (active, completed, on_hold, archived)
- `due_date`: Date (optional)
- `task_count`: Integer (computed)
- `completed_task_count`: Integer (computed)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

### Task
- `id`: UUID (auto-generated)
- `title`: String (required, max 300 chars)
- `description`: String (optional, max 5000 chars)
- `status`: Enum (todo, in_progress, completed, cancelled)
- `priority`: Enum (low, medium, high, urgent)
- `project_id`: UUID (optional, foreign key)
- `due_date`: Date (optional)
- `is_overdue`: Boolean (computed)
- `project_name`: String (computed)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for reverse proxy setups | (empty) |