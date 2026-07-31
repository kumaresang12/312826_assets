# Migration Tracker API

API for tracking Angular to React migration progress, component status, and team assignments.

## Features

- **Component Management**: Track Angular components and their migration status
- **Team Members**: Manage team assignments and proficiency tracking
- **Migration Tasks**: Create and track individual migration tasks
- **Dashboard**: View aggregated migration statistics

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
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{id}` - Get team member by ID
- `PUT /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Delete a team member

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all migration tasks
- `POST /api/v1/migration-tasks` - Create a new migration task
- `GET /api/v1/migration-tasks/{id}` - Get migration task by ID
- `PUT /api/v1/migration-tasks/{id}` - Update a migration task
- `DELETE /api/v1/migration-tasks/{id}` - Delete a migration task

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary statistics

## Query Parameters

### Components List
- `search` - Search by component name
- `status` - Filter by status (not_started, in_progress, testing, completed, blocked)
- `wave` - Filter by migration wave (0-5)
- `component_type` - Filter by type (utility, leaf, container, feature, root)
- `assigned_to_id` - Filter by assigned team member
- `sort_by` - Sort field (name, wave, status, priority, created_at, updated_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (1-100)

### Team Members List
- `search` - Search by name or email
- `role` - Filter by role
- `sort_by` - Sort field (name, role, proficiency_score, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (1-100)

### Migration Tasks List
- `search` - Search by task title
- `status` - Filter by status (pending, in_progress, review, completed, blocked)
- `priority` - Filter by priority (low, medium, high, critical)
- `component_id` - Filter by component
- `assignee_id` - Filter by assignee
- `sort_by` - Sort field (title, status, priority, due_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (1-100)

## Data Storage

This API uses an in-memory data store. Data is seeded on startup with sample components, team members, and migration tasks. Note that all data will be lost when the server restarts.

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`