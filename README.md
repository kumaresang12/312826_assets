# Cloud Migration Manager API

API for managing wave-based cloud migration deployments with automated pipelines.

## Features

- **Waves**: Organize migrations into time-bound waves with priority levels
- **Applications**: Track applications scheduled for migration with dependencies
- **Deployments**: Manage deployment pipelines with multiple strategies (blue-green, rolling, canary, recreate)
- **Dashboard**: Real-time migration progress and statistics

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
docker build -t cloud-migration-manager .
```

2. Run the container:
```bash
docker run -p 8000:8000 cloud-migration-manager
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

### Deployments
- `GET /api/v1/deployments` - List all deployments
- `POST /api/v1/deployments` - Trigger a new deployment
- `GET /api/v1/deployments/{deployment_id}` - Get deployment details
- `DELETE /api/v1/deployments/{deployment_id}` - Delete a deployment record
- `POST /api/v1/deployments/{deployment_id}/rollback` - Rollback a deployment

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Data Models

### Wave Status
- `planned` - Wave is scheduled for future
- `in_progress` - Wave is currently active
- `completed` - All applications migrated
- `paused` - Wave temporarily halted

### Application Status
- `pending` - Not yet started
- `in_progress` - Currently being migrated
- `migrated` - Successfully migrated
- `failed` - Migration failed
- `rollback` - Rolled back to previous state

### Deployment Status
- `queued` - Waiting to start
- `running` - Currently executing
- `success` - Completed successfully
- `failed` - Deployment failed
- `rolled_back` - Reverted to previous version

### Deployment Strategies
- `blue_green` - Zero-downtime with parallel environments
- `rolling` - Gradual replacement of instances
- `canary` - Incremental traffic shifting
- `recreate` - Stop old, start new (with downtime)

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/myapp`)

## Sample Data

The application starts with pre-seeded sample data including:
- 3 migration waves
- 5 applications with dependencies
- 3 deployment records

This allows immediate testing and exploration of the API.