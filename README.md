# Task Management API

A task management application for tracking projects and tasks with team collaboration features.

## Features

- **Projects**: Create, update, delete, and list projects with status tracking
- **Tasks**: Manage tasks with priorities, statuses, due dates, and assignees
- **Team Members**: Manage team members with roles and track task assignments
- **Dashboard**: Get aggregated statistics for projects, tasks, and team

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository and navigate to the project directory

2. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

Build and run with Docker:

```bash
docker build -t task-management-api .
docker run -p 8000:8000 task-management-api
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
- `DELETE /api/v1/team-members/{member_id}` - Delete a team member

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Project
- `id`: UUID (auto-generated)
- `name`: String (required, max 100 chars)
- `description`: String (optional, max 1000 chars)
- `status`: Enum (active, completed, on_hold, archived)
- `due_date`: Date (optional)
- `task_count`: Integer (computed)
- `created_at`, `updated_at`: DateTime (auto-managed)

### Task
- `id`: UUID (auto-generated)
- `task_number`: String (auto-generated, format: TASK-NNN)
- `title`: String (required, max 200 chars)
- `description`: String (optional, max 2000 chars)
- `project_id`: UUID (required, references Project)
- `assignee_id`: UUID (optional, references TeamMember)
- `status`: Enum (todo, in_progress, review, done)
- `priority`: Enum (low, medium, high, urgent)
- `due_date`: Date (optional)
- `is_overdue`: Boolean (computed)
- `project_name`, `assignee_name`: String (computed)
- `created_at`, `updated_at`: DateTime (auto-managed)

### TeamMember
- `id`: UUID (auto-generated)
- `name`: String (required, max 100 chars)
- `email`: String (required, unique, format: email)
- `role`: Enum (admin, manager, developer, designer, qa)
- `avatar_url`: String (optional, format: uri)
- `is_active`: Boolean (default: true)
- `assigned_tasks_count`: Integer (computed)
- `created_at`, `updated_at`: DateTime (auto-managed)

## Sample Data

The application comes with pre-seeded sample data including:
- 4 projects in various statuses
- 10 tasks across different projects
- 5 team members with different roles

This data is automatically loaded when the application starts.