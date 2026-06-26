# Task Management Application API

A task management application API with projects, tasks, and team members.

## Features

- **Projects**: Create, read, update, and delete projects with status tracking
- **Tasks**: Manage tasks with priorities, statuses, due dates, and assignees
- **Team Members**: Manage team members with roles and active status
- **Dashboard**: Get aggregated statistics for overview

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

### Using Docker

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

### Team Members
- `GET /api/v1/team-members` - List all team members (with filtering, sorting, pagination)
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{team_member_id}` - Get team member by ID
- `PUT /api/v1/team-members/{team_member_id}` - Update a team member
- `DELETE /api/v1/team-members/{team_member_id}` - Delete a team member

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Project
- `id`: UUID (auto-generated)
- `name`: String (required, unique)
- `description`: String (optional)
- `status`: enum [active, completed, on_hold, archived]
- `due_date`: Date (optional)
- `task_count`: Integer (computed)
- `completed_task_count`: Integer (computed)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

### Task
- `id`: UUID (auto-generated)
- `title`: String (required)
- `description`: String (optional)
- `status`: enum [todo, in_progress, review, done]
- `priority`: enum [low, medium, high, urgent]
- `project_id`: UUID (required, FK to Project)
- `assignee_id`: UUID (optional, FK to TeamMember)
- `due_date`: Date (optional)
- `is_overdue`: Boolean (computed)
- `project_name`: String (computed)
- `assignee_name`: String (computed)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

### Team Member
- `id`: UUID (auto-generated)
- `name`: String (required)
- `email`: String (required, unique)
- `role`: enum [admin, manager, developer, designer, qa]
- `avatar_url`: String (optional)
- `is_active`: Boolean (default: true)
- `assigned_task_count`: Integer (computed)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

## Sample Data

The application comes pre-seeded with:
- 5 team members with various roles
- 4 projects in different statuses
- 7 tasks across different projects

## Environment Variables

- `APP_BASE_PATH`: Optional base path prefix for all routes (default: empty)