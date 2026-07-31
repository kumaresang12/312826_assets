# Migration Tracker API

API for tracking Angular-to-React migration progress, components, and team assignments.

## Features

- **Component Tracking**: Track migration status, complexity, and progress for each Angular component
- **Team Management**: Manage team members, roles, and React certification status
- **Task Management**: Create and track migration tasks with priorities and due dates
- **Dashboard Statistics**: Get aggregated stats on migration progress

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
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Components
- `GET /api/v1/components` - List all components (with filtering and pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Team Members
- `GET /api/v1/team-members` - List all team members (with filtering and pagination)
- `POST /api/v1/team-members` - Add a new team member
- `GET /api/v1/team-members/{id}` - Get team member by ID
- `PUT /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Remove a team member

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all tasks (with filtering and pagination)
- `POST /api/v1/migration-tasks` - Create a new task
- `GET /api/v1/migration-tasks/{id}` - Get task by ID
- `PUT /api/v1/migration-tasks/{id}` - Update a task
- `DELETE /api/v1/migration-tasks/{id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

## Query Parameters

### Components List
- `search` - Search by component name
- `status` - Filter by status (not_started, in_progress, in_review, completed, blocked)
- `phase` - Filter by phase (foundation, feature_migration, critical_path, decommission)
- `assigned_to` - Filter by assigned team member UUID
- `sort_by` - Sort field (name, status, complexity, created_at, updated_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members List
- `search` - Search by name or email
- `role` - Filter by role (migration_lead, technical_lead, engineer, contractor, consultant)
- `certification_status` - Filter by React certification (not_started, in_progress, certified)
- `sort_by` - Sort field (name, role, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Migration Tasks List
- `search` - Search by title
- `status` - Filter by status (todo, in_progress, in_review, done, blocked)
- `priority` - Filter by priority (low, medium, high, critical)
- `component_id` - Filter by component UUID
- `assigned_to` - Filter by assignee UUID
- `sort_by` - Sort field (title, status, priority, due_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Storage

This application uses an in-memory data store. Data is seeded on startup with sample components, team members, and tasks. Data will be reset when the application restarts.

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`