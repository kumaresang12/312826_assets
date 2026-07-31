# Migration Tracker API

API for tracking Angular-to-React migration project progress, modules, and team performance.

## Features

- **Modules**: Track migration modules with status, progress, and quality metrics
- **Tasks**: Manage tasks with priorities, assignments, and due dates
- **Team Members**: Manage team members across migration and BAU teams
- **Dashboard**: Get aggregated statistics and metrics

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

Or with uvicorn directly:
```bash
uvicorn src.main:app --reload
```

3. Access the API at `http://localhost:8000`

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
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{member_id}` - Get a specific team member
- `PUT /api/v1/team-members/{member_id}` - Update a team member
- `DELETE /api/v1/team-members/{member_id}` - Delete a team member

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Modules
- `search` - Search by module name
- `status` - Filter by status (not_started, in_progress, testing, deployed, rolled_back)
- `epic` - Filter by epic (M1, M2, M3, M4)
- `sort_by` - Sort field (name, status, progress_percent, target_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Tasks
- `search` - Search by task title
- `module_id` - Filter by module
- `status` - Filter by status (todo, in_progress, in_review, completed, blocked)
- `priority` - Filter by priority (low, medium, high, critical)
- `assignee_id` - Filter by assignee
- `sort_by` - Sort field (title, status, priority, due_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Team Members
- `search` - Search by name or email
- `role` - Filter by role (developer, tech_lead, qa_engineer, project_manager, architect)
- `team` - Filter by team (migration, bau)
- `sort_by` - Sort field (name, role, team, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This API uses an in-memory data store. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path for reverse proxy deployments