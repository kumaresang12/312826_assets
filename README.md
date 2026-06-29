# Migration Tracker API

API for tracking Angular to React module migration progress, tasks, and team assignments.

## Features

- Track migration modules with status, risk level, and progress
- Manage migration tasks with priorities and due dates
- Team member assignment and workload tracking
- Dashboard statistics for migration progress overview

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
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get a specific module
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get a specific task
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Team Members
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Add a new team member
- `GET /api/v1/team-members/{member_id}` - Get a specific team member
- `PUT /api/v1/team-members/{member_id}` - Update a team member
- `DELETE /api/v1/team-members/{member_id}` - Remove a team member

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

## Query Parameters

### Modules List
- `search` - Search by module name
- `status` - Filter by status (pending, in_progress, testing, completed)
- `risk_level` - Filter by risk level (low, medium, high)
- `sort_by` - Sort field (name, status, risk_level, progress, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Tasks List
- `search` - Search by task title
- `module_id` - Filter by module
- `assignee_id` - Filter by assignee
- `status` - Filter by status (todo, in_progress, review, done)
- `priority` - Filter by priority (low, medium, high, critical)
- `sort_by` - Sort field (title, status, priority, due_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members List
- `search` - Search by name or email
- `role` - Filter by role (developer, lead, reviewer, sme)
- `sort_by` - Sort field (name, role, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Model

### Module
- Status: pending → in_progress → testing → completed
- Risk Level: low, medium, high
- Progress: 0-100%
- Test Coverage: 0-100%

### Task
- Status: todo → in_progress → review → done
- Priority: low, medium, high, critical
- Auto-generated task number (TASK-001, TASK-002, etc.)

### Team Member
- Roles: developer, lead, reviewer, sme
- Unique email constraint

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes