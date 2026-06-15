# Task Management API

RESTful API for task CRUD operations with three-status workflow, assignment, priority levels, and audit logging.

## Features

- **Task Management**: Create, read, update, and delete tasks
- **Three-Status Workflow**: TO_DO → IN_PROGRESS → DONE
- **Priority Levels**: HIGH, MEDIUM, LOW
- **Team Member Assignment**: Assign tasks to team members
- **Audit Logging**: Track all changes to tasks
- **Dashboard Statistics**: View task metrics and recent activity
- **Bulk Operations**: Update status for multiple tasks at once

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

3. Open http://localhost:8000/api/v1/health to verify the API is running.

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
- `GET /api/v1/health` - Check service health

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering, sorting, and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get a specific task
- `PATCH /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Delete a task
- `PATCH /api/v1/tasks/bulk/status` - Bulk update task statuses
- `GET /api/v1/tasks/{id}/audit-log` - Get task audit history

### Team Members
- `GET /api/v1/team-members` - List team members
- `POST /api/v1/team-members` - Create a team member
- `GET /api/v1/team-members/{id}` - Get a specific team member
- `PATCH /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Soft delete a team member

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### List Tasks
- `status` - Filter by status (TO_DO, IN_PROGRESS, DONE)
- `priority` - Filter by priority (HIGH, MEDIUM, LOW)
- `assignee_id` - Filter by assignee UUID
- `created_by` - Filter by creator UUID
- `search` - Search in title and description
- `sort_by` - Sort field (created_at, updated_at, priority, status, title)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### List Team Members
- `is_active` - Filter by active status
- `search` - Search by name or email
- `page` - Page number
- `page_size` - Items per page

## Data Storage

This API uses in-memory storage. Data persists only for the lifetime of the application process. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes