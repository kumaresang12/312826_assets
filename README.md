# Angular Migration Tracker API

API for tracking React to Angular migration progress, components, and tasks.

## Features

- **Component Management**: Track React components being migrated to Angular
- **Task Tracking**: Manage migration tasks with priorities, assignees, and due dates
- **Phase Management**: 8-phase migration plan with progress tracking
- **Dashboard Statistics**: Real-time migration progress metrics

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
docker build -t angular-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 angular-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Components
- `GET /api/v1/components` - List components with filtering and pagination
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Delete a task

### Phases
- `GET /api/v1/phases` - List all migration phases
- `GET /api/v1/phases/{id}` - Get phase details
- `PUT /api/v1/phases/{id}` - Update phase status

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics

## Query Parameters

### Components
- `search` - Search by component name
- `component_type` - Filter by type (functional, class-based)
- `state_management` - Filter by state management (redux, context, local)
- `migration_status` - Filter by status (pending, in_progress, completed, blocked)
- `migration_phase` - Filter by phase (1-8)
- `sort_by` - Sort field (name, priority, created_at, migration_status)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

### Tasks
- `search` - Search by task title
- `component_id` - Filter by component
- `status` - Filter by status (todo, in_progress, review, completed)
- `priority` - Filter by priority (low, medium, high, critical)
- `assignee` - Filter by assignee
- `sort_by` - Sort field (title, priority, due_date, created_at, status)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

## Data Model

### Component
- Tracks React components for migration
- Fields: name, description, component_type, state_management, react_path, angular_path, migration_phase, migration_status, priority, typescript_coverage, notes

### Task
- Migration tasks associated with components
- Fields: title, description, component_id, status, priority, assignee, due_date, estimated_hours, actual_hours

### Phase
- 8 predefined migration phases
- Fields: phase_number, name, description, start_week, end_week, status, notes

## API Documentation

Interactive API documentation available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`