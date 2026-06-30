# Task Management API

API for a task management application with projects, tasks, and user management.

## Features

- **Projects**: Create, read, update, and delete projects with status tracking
- **Tasks**: Manage tasks with priority levels, status tracking, and project association
- **Dashboard**: View aggregate statistics and recent tasks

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
- `GET /api/v1/projects` - List all projects (with filtering, sorting, pagination)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-tasks` - Get recent tasks

## API Documentation

Once the server is running, access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Project
- `id`: UUID (auto-generated)
- `name`: String (required, max 100 chars)
- `description`: String (optional, max 500 chars)
- `status`: Enum [active, completed, archived]
- `due_date`: Date (optional)
- `task_count`: Integer (computed)
- `completed_task_count`: Integer (computed)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

### Task
- `id`: UUID (auto-generated)
- `title`: String (required, max 200 chars)
- `description`: String (optional, max 2000 chars)
- `status`: Enum [todo, in_progress, done]
- `priority`: Enum [low, medium, high]
- `project_id`: UUID (optional, references Project)
- `due_date`: Date (optional)
- `project_name`: String (computed)
- `is_overdue`: Boolean (computed)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

## Environment Variables

- `APP_BASE_PATH`: Base path prefix for all routes (optional)