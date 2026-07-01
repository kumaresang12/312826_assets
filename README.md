# Task Management System API

A task and project management application for team collaboration.

## Features

- **Projects**: Create, update, delete, and list projects with filtering and pagination
- **Tasks**: Manage tasks with assignment, priorities, and status tracking
- **Team Members**: Manage team members with role-based organization
- **Dashboard**: Get summary statistics and recent activity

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
docker build -t task-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 task-management-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Tasks
- `GET /api/v1/tasks` - List all tasks
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Team Members
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{member_id}` - Get team member by ID
- `PUT /api/v1/team-members/{member_id}` - Update a team member
- `DELETE /api/v1/team-members/{member_id}` - Delete a team member

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard statistics

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data is seeded with sample projects, tasks, and team members on startup. Note that all data will be lost when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)