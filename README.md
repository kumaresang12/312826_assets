# Task Management Application API

A task management application with full CRUD operations for projects and tasks.

## Features

- **Projects**: Create, read, update, delete projects with status tracking
- **Tasks**: Manage tasks with priority, status, and due dates
- **Dashboard**: View aggregated statistics for projects and tasks
- **Filtering & Sorting**: Search, filter, and sort projects and tasks
- **Pagination**: Paginated list endpoints for efficient data retrieval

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t task-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 task-management-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Projects
- `GET /api/v1/projects` - List all projects (with pagination, filtering, sorting)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get a project by ID
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project (cascades to tasks)

### Tasks
- `GET /api/v1/tasks` - List all tasks (with pagination, filtering, sorting)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get a task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Models

### Project
- `id`: UUID (auto-generated)
- `name`: String (1-100 characters, required)
- `description`: String (up to 500 characters, optional)
- `status`: Enum (active, completed, on_hold, archived)
- `due_date`: Date (optional)
- `task_count`: Integer (computed)
- `completed_task_count`: Integer (computed)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

### Task
- `id`: UUID (auto-generated)
- `title`: String (1-150 characters, required)
- `description`: String (up to 1000 characters, optional)
- `project_id`: UUID (required, FK to Project)
- `status`: Enum (todo, in_progress, review, done)
- `priority`: Enum (low, medium, high, urgent)
- `due_date`: Date (optional)
- `project_name`: String (computed from Project)
- `is_overdue`: Boolean (computed)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

## Query Parameters

### Projects List
- `search`: Search by name or description
- `status`: Filter by status (active, completed, on_hold, archived)
- `sort_by`: Sort field (name, created_at, due_date, status)
- `order`: Sort order (asc, desc)
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20, max: 100)

### Tasks List
- `search`: Search by title or description
- `project_id`: Filter by project
- `status`: Filter by status (todo, in_progress, review, done)
- `priority`: Filter by priority (low, medium, high, urgent)
- `sort_by`: Sort field (title, created_at, due_date, priority, status)
- `order`: Sort order (asc, desc)
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20, max: 100)

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`