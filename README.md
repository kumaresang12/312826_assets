# Projects View Management API

A comprehensive projects management API enabling users to browse, manage, and organize their projects with full CRUD operations.

## Features

- **Project Management**: Create, read, update, and delete projects
- **Task Management**: Create and manage tasks within projects
- **Dashboard**: View statistics and recent activity
- **Search & Filter**: Search projects by name, filter by status
- **Pagination**: Paginated project listings with sorting
- **In-Memory Storage**: No external database required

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
docker build -t projects-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 projects-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Projects
- `GET /api/v1/projects` - List all projects (with search, filter, sort, pagination)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get a project by ID
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Tasks
- `GET /api/v1/projects/{project_id}/tasks` - List tasks for a project
- `POST /api/v1/projects/{project_id}/tasks` - Create a task in a project
- `GET /api/v1/tasks/{task_id}` - Get a task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get summary statistics
- `GET /api/v1/dashboard/recent-projects` - Get recently updated projects
- `GET /api/v1/dashboard/recent-tasks` - Get recently updated tasks

## Project Status Values
- `active` - Currently in progress
- `on_hold` - Temporarily paused
- `completed` - Finished
- `archived` - No longer active

## Task Status Values
- `todo` - Not started
- `in_progress` - Currently being worked on
- `done` - Completed

## Task Priority Values
- `low` - Low priority
- `medium` - Medium priority
- `high` - High priority

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`