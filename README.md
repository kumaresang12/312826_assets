# Migration Tracker API

API for tracking React to Angular migration progress, managing components, and monitoring migration tasks.

## Features

- **Component Management**: Track React components being migrated to Angular
- **Task Management**: Create and manage migration tasks with assignments
- **Dashboard Analytics**: View migration progress, phase status, and recent activity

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
- `GET /api/v1/health` - Service health status

### Components
- `GET /api/v1/components` - List components with filtering and pagination
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get task by ID
- `PUT /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics
- `GET /api/v1/dashboard/phase-progress` - Get progress by phase
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

## Query Parameters

### Components List
- `search` - Search by component name
- `component_type` - Filter by type (functional, class-based)
- `state_type` - Filter by state (redux, context, local)
- `migration_status` - Filter by status (pending, in_progress, completed, blocked)
- `phase` - Filter by phase (1-8)
- `sort_by` - Sort field (name, component_type, migration_status, priority, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Tasks List
- `search` - Search by task title
- `status` - Filter by status (todo, in_progress, review, completed)
- `priority` - Filter by priority (low, medium, high, critical)
- `component_id` - Filter by component UUID
- `assignee` - Filter by assignee name
- `sort_by` - Sort field (title, status, priority, due_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Model

### Component
- `id` - UUID (auto-generated)
- `name` - Component name (unique, max 150 chars)
- `description` - Description (max 500 chars)
- `component_type` - functional or class-based
- `state_type` - redux, context, or local
- `migration_status` - pending, in_progress, completed, or blocked
- `phase` - Migration phase (1-8)
- `priority` - low, medium, high, or critical
- `typescript_coverage` - Coverage percentage (0-100)
- `react_path` - Original React component path
- `angular_path` - Target Angular component path
- `notes` - Additional notes
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

### Task
- `id` - UUID (auto-generated)
- `task_number` - Auto-generated (TSK-001, TSK-002, etc.)
- `title` - Task title (max 200 chars)
- `description` - Description (max 2000 chars)
- `status` - todo, in_progress, review, or completed
- `priority` - low, medium, high, or critical
- `component_id` - Related component UUID (optional)
- `assignee` - Assigned team member
- `due_date` - Due date
- `estimated_hours` - Estimated hours
- `actual_hours` - Actual hours spent
- `is_overdue` - Computed field
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## API Documentation

Interactive API documentation available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`