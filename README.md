# Angular Migration Demo API

Task management API demonstrating Angular migration patterns with projects and tasks.

## Features

- Project management (CRUD operations)
- Task management with project associations
- Dashboard statistics
- Pagination, filtering, and sorting
- In-memory data storage (no database required)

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
docker build -t angular-migration-demo-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 angular-migration-demo-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Projects
- `GET /api/v1/projects` - List all projects (with pagination, filtering, sorting)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project (cascades to tasks)

### Tasks
- `GET /api/v1/tasks` - List all tasks (with pagination, filtering, sorting)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated statistics

## Query Parameters

### List Projects
- `search` - Search by project name
- `status` - Filter by status (active, on_hold, completed, archived)
- `sort_by` - Sort field (name, created_at, due_date, status)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### List Tasks
- `search` - Search by task title
- `project_id` - Filter by project
- `status` - Filter by status (todo, in_progress, review, done)
- `priority` - Filter by priority (low, medium, high, urgent)
- `sort_by` - Sort field (title, created_at, due_date, priority, status)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`