# Cloud Migration Tracker API

API for tracking and managing phased cloud migration of applications across defined waves.

## Features

- **Waves Management**: Plan and track migration waves with sequencing
- **Applications Tracking**: Monitor application migration status and criticality
- **Migration Tasks**: Create and manage tasks for each application migration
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
- `GET /api/v1/health` - Service health status

### Waves
- `GET /api/v1/waves` - List all migration waves
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{wave_id}` - Get wave details
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Applications
- `GET /api/v1/applications` - List all applications
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{application_id}` - Get application details
- `PUT /api/v1/applications/{application_id}` - Update an application
- `DELETE /api/v1/applications/{application_id}` - Delete an application

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all migration tasks
- `POST /api/v1/migration-tasks` - Create a new task
- `GET /api/v1/migration-tasks/{task_id}` - Get task details
- `PUT /api/v1/migration-tasks/{task_id}` - Update a task
- `DELETE /api/v1/migration-tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Query Parameters

### Filtering
- `search` - Text search on name/description fields
- `status` - Filter by status
- `wave_id` - Filter applications by wave
- `criticality` - Filter applications by criticality level
- `application_id` - Filter tasks by application
- `assigned_to` - Filter tasks by assignee

### Sorting
- `sort_by` - Field to sort by
- `order` - Sort order (`asc` or `desc`)

### Pagination
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Models

### Wave Status
- `planned` - Wave is scheduled for future
- `in_progress` - Migration is ongoing
- `completed` - All applications migrated
- `cancelled` - Wave was cancelled

### Application Status
- `not_started` - Migration not yet begun
- `in_progress` - Currently being migrated
- `migrated` - Successfully migrated
- `failed` - Migration failed
- `on_hold` - Migration paused

### Application Criticality
- `low` - Non-critical application
- `medium` - Standard business application
- `high` - Important business application
- `critical` - Mission-critical application

### Task Status
- `pending` - Task not started
- `in_progress` - Task is being worked on
- `completed` - Task finished successfully
- `blocked` - Task is blocked by dependencies
- `failed` - Task failed

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes