# Task Management API

RESTful API for task operations with three-status workflow, assignment, priority levels, and audit logging.

## Features

- **Task Management**: Create, read, update, and delete tasks
- **Three-Status Workflow**: TO_DO → IN_PROGRESS → DONE
- **Priority Levels**: HIGH, MEDIUM, LOW
- **User Assignment**: Assign tasks to team members
- **Audit Logging**: Track all changes to tasks
- **Dashboard**: View task statistics and recent activity
- **Bulk Operations**: Update multiple task statuses at once

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t task-management-api .

# Run the container
docker run -p 8000:8000 task-management-api
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Tasks
- `GET /api/v1/tasks` - List tasks with filters and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get a single task
- `PATCH /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Delete a task
- `PATCH /api/v1/tasks/bulk/status` - Bulk update task status
- `GET /api/v1/tasks/{id}/audit-log` - Get task audit log

### Users
- `GET /api/v1/users` - List team members
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{id}` - Get a single user
- `PATCH /api/v1/users/{id}` - Update a user
- `DELETE /api/v1/users/{id}` - Soft-delete a user

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/activity` - Get recent activity

## Query Parameters

### Task Filtering
- `status`: Filter by status (TO_DO, IN_PROGRESS, DONE)
- `priority`: Filter by priority (HIGH, MEDIUM, LOW)
- `assignee_id`: Filter by assignee user ID
- `created_by`: Filter by creator user ID
- `search`: Search in title and description

### Sorting
- `sort_by`: Field to sort by (created_at, updated_at, priority, status, title)
- `order`: Sort order (asc, desc)

### Pagination
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20, max: 100)

## Environment Variables

- `APP_BASE_PATH`: Base path prefix for all routes (optional)

## Data Model

### User
- `id`: UUID (auto-generated)
- `email`: String (unique, required)
- `name`: String (required)
- `avatar_url`: String (optional)
- `is_active`: Boolean (default: true)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

### Task
- `id`: UUID (auto-generated)
- `title`: String (required, max 255 chars)
- `description`: Text (optional, max 1000 chars)
- `status`: Enum (TO_DO, IN_PROGRESS, DONE)
- `priority`: Enum (HIGH, MEDIUM, LOW)
- `assignee_id`: UUID (optional, FK to User)
- `created_by`: UUID (required, FK to User)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)
- `status_updated_at`: DateTime (auto-set on status change)
- `assigned_at`: DateTime (auto-set on assignment)
- `completed_at`: DateTime (auto-set when status is DONE)

### TaskAuditLog
- `id`: UUID (auto-generated)
- `task_id`: UUID (FK to Task)
- `action`: Enum (CREATED, UPDATED, STATUS_CHANGED, ASSIGNED, UNASSIGNED, DELETED)
- `field_name`: String (optional)
- `old_value`: Text (optional)
- `new_value`: Text (optional)
- `changed_by`: UUID (FK to User)
- `changed_at`: DateTime (auto-generated)

## Sample Data

The API comes pre-seeded with sample data:
- 3 team members (Alice, Bob, Carol)
- 4 tasks with various statuses and priorities
- Related audit log entries