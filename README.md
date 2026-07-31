# Migration Tracker API

API for tracking Angular-to-React migration progress, managing components, and monitoring deployment waves.

## Features

- **Component Management**: Track Angular components being migrated to React
- **Wave Tracking**: Monitor 3-phase deployment waves with traffic percentage rollout
- **Issue Management**: Log and track migration-related issues with severity levels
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
- `GET /api/v1/health` - Service health status

### Components
- `GET /api/v1/components` - List components with filtering/pagination
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update component
- `DELETE /api/v1/components/{id}` - Delete component

### Waves
- `GET /api/v1/waves` - List all migration waves
- `GET /api/v1/waves/{id}` - Get wave details
- `PUT /api/v1/waves/{id}` - Update wave status

### Issues
- `GET /api/v1/issues` - List issues with filtering/pagination
- `POST /api/v1/issues` - Create a new issue
- `GET /api/v1/issues/{id}` - Get issue details
- `PUT /api/v1/issues/{id}` - Update issue
- `DELETE /api/v1/issues/{id}` - Delete issue

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics

## Query Parameters

### Components List
- `search` - Search by component name
- `migration_status` - Filter by status (pending, in_progress, migrated, tested, deployed)
- `wave` - Filter by wave number (1, 2, 3)
- `component_type` - Filter by type (primitive, compound, page, feature)
- `sort_by` - Sort field (name, created_at, priority, migration_status)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Issues List
- `search` - Search by title or description
- `severity` - Filter by severity (p1, p2, p3, p4)
- `status` - Filter by status (open, in_progress, resolved, closed)
- `component_id` - Filter by component
- `sort_by` - Sort field (created_at, severity, status)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Model

### Component
- Tracks individual UI components being migrated
- Fields: name, description, component_type, wave, angular_path, react_path, priority, estimated_hours, actual_hours, migration_status, test_coverage, assignee

### Wave
- Represents a migration deployment phase
- Fields: wave_number, name, description, status, planned_hours, actual_hours, start_date, target_end_date, actual_end_date, traffic_percentage

### Issue
- Tracks migration-related problems
- Fields: issue_number, title, description, severity, status, component_id, assignee, steps_to_reproduce, resolution

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)