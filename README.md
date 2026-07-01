# Poptimus Task Manager

A task management application with project organization, task tracking, and team member management built with FastAPI.

## Features

- **Project Management**: Create, update, delete, and list projects with filtering and pagination
- **Task Tracking**: Manage tasks with priorities, statuses, and due dates
- **Team Members**: Track team members with roles and task assignments
- **Dashboard**: View summary statistics across all entities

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

3. Open http://localhost:8000/docs for API documentation

### Docker

1. Build the image:
```bash
docker build -t poptimus-task-manager .
```

2. Run the container:
```bash
docker run -p 8000:8000 poptimus-task-manager
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Projects
- `GET /api/v1/projects` - List all projects (with filtering, sorting, pagination)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Team Members
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{member_id}` - Get team member details
- `PUT /api/v1/team-members/{member_id}` - Update a team member
- `DELETE /api/v1/team-members/{member_id}` - Soft delete a team member

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Models

### Project Status
- `active`, `completed`, `on_hold`, `archived`

### Task Status
- `todo`, `in_progress`, `review`, `completed`

### Task Priority
- `low`, `medium`, `high`, `urgent`

### Team Member Roles
- `admin`, `manager`, `developer`, `designer`, `qa`

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)