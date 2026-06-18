# AWS Migration Tracker API

API for tracking and managing AWS cloud migration waves, applications, and execution tasks.

## Features

- **Waves Management**: Create and manage migration waves with scheduling and status tracking
- **Application Tracking**: Track applications through the migration lifecycle
- **Task Management**: Manage migration tasks with priorities, assignees, and due dates
- **Dashboard**: Get summary statistics and migration progress metrics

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

3. Access the API at `http://localhost:8000/api/v1/`

### Docker

1. Build the image:
```bash
docker build -t aws-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 aws-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Waves
- `GET /api/v1/waves` - List all migration waves
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{wave_id}` - Get wave by ID
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Applications
- `GET /api/v1/applications` - List all applications
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{application_id}` - Get application by ID
- `PUT /api/v1/applications/{application_id}` - Update an application
- `DELETE /api/v1/applications/{application_id}` - Delete an application

### Tasks
- `GET /api/v1/tasks` - List all tasks
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Query Parameters

### Applications List
- `search` - Search by name
- `wave_id` - Filter by wave
- `status` - Filter by status (not_started, in_progress, migrated, validated, retired)
- `tier` - Filter by tier (tier_1, tier_2, tier_3)
- `sort_by` - Sort field (name, status, tier, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

### Tasks List
- `search` - Search by title
- `application_id` - Filter by application
- `status` - Filter by status (pending, in_progress, completed, blocked, failed)
- `priority` - Filter by priority (low, medium, high, critical)
- `assignee` - Filter by assignee
- `sort_by` - Sort field (title, status, priority, due_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

## Data Model

### Wave
- Migration wave representing a phase of the migration project
- Status: planned, in_progress, completed, on_hold

### Application
- Application being migrated to AWS
- Tier: tier_1 (critical), tier_2 (important), tier_3 (standard)
- Strategy: rehost, replatform, refactor, retire, retain
- Status: not_started, in_progress, migrated, validated, retired

### Task
- Individual migration task associated with an application
- Priority: low, medium, high, critical
- Status: pending, in_progress, completed, blocked, failed

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)