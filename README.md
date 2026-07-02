# Beta Task Management System API

REST API for managing tasks and projects with task-project associations.

## Features

- **Projects**: Create, read, update, and delete projects
- **Tasks**: Create, read, update, and delete tasks with project associations
- **Dashboard**: Aggregated statistics and recent activity
- **Filtering & Pagination**: Search, filter, sort, and paginate all list endpoints

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

3. Access the API at `http://localhost:8000/api/v1`

### Docker

1. Build the image:
```bash
docker build -t beta-task-management .
```

2. Run the container:
```bash
docker run -p 8000:8000 beta-task-management
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Projects
- `GET /api/v1/projects` - List all projects (with pagination, filtering, sorting)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get a specific project
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project
- `GET /api/v1/projects/{project_id}/tasks` - List tasks for a project

### Tasks
- `GET /api/v1/tasks` - List all tasks (with pagination, filtering, sorting)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get a specific task
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Models

### Project Status
- `active` - Project is currently active
- `on_hold` - Project is temporarily paused
- `completed` - Project is finished
- `archived` - Project is archived

### Task Status
- `todo` - Task not started
- `in_progress` - Task is being worked on
- `review` - Task is under review
- `done` - Task is completed

### Task Priority
- `low` - Low priority
- `medium` - Medium priority
- `high` - High priority
- `urgent` - Urgent priority

## API Documentation

Once the server is running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`