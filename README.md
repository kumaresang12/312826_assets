# Cloud Migration Tracker API

API for managing wave-based cloud migration of applications with configuration documentation.

## Features

- **Wave Management**: Create and track migration waves with scheduling
- **Application Tracking**: Manage applications being migrated with detailed metadata
- **Execution Management**: Track individual migration executions with status and validation
- **Dashboard**: View summary statistics and migration progress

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
docker build -t cloud-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 cloud-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Waves
- `GET /api/v1/waves` - List all migration waves
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{id}` - Get wave by ID
- `PUT /api/v1/waves/{id}` - Update wave
- `DELETE /api/v1/waves/{id}` - Delete wave

### Applications
- `GET /api/v1/applications` - List applications with filtering and pagination
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application by ID
- `PUT /api/v1/applications/{id}` - Update application
- `DELETE /api/v1/applications/{id}` - Delete application

### Executions
- `GET /api/v1/executions` - List executions with filtering and pagination
- `POST /api/v1/executions` - Create a new execution
- `GET /api/v1/executions/{id}` - Get execution by ID
- `PUT /api/v1/executions/{id}` - Update execution
- `DELETE /api/v1/executions/{id}` - Delete execution

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Query Parameters

### Applications List
- `search` - Search by name or description
- `migration_pattern` - Filter by pattern (rehost, replatform, refactor)
- `status` - Filter by status (pending, in_progress, completed, failed, rollback)
- `wave_id` - Filter by wave ID
- `criticality` - Filter by criticality (low, medium, high, critical)
- `sort_by` - Sort field (name, created_at, criticality, status)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Executions List
- `application_id` - Filter by application ID
- `wave_id` - Filter by wave ID
- `status` - Filter by status (scheduled, running, paused, completed, failed, rolled_back)
- `sort_by` - Sort field (scheduled_start, created_at, status)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Models

### Wave Statuses
- `planned` - Wave is scheduled for future
- `in_progress` - Wave is currently active
- `completed` - Wave has been completed
- `on_hold` - Wave is paused

### Application Statuses
- `pending` - Not yet started
- `in_progress` - Migration in progress
- `completed` - Successfully migrated
- `failed` - Migration failed
- `rollback` - Rolled back to previous state

### Migration Patterns
- `rehost` - Lift and shift
- `replatform` - Lift, tinker, and shift
- `refactor` - Re-architect

### Execution Statuses
- `scheduled` - Planned for future
- `running` - Currently executing
- `paused` - Temporarily stopped
- `completed` - Successfully finished
- `failed` - Execution failed
- `rolled_back` - Rolled back due to issues

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes