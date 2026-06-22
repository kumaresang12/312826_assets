# Cloud Migration Tracker API

API for tracking wave-based application migration with automated deployment pipelines.

## Features

- **Wave Management**: Organize migrations into waves with scheduling and status tracking
- **Application Tracking**: Track applications with database types, complexity, and dependencies
- **Deployment Pipelines**: Manage deployments with blue-green, canary, rolling, and parallel strategies
- **Dashboard**: Real-time summary of migration progress

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`.

### Docker

```bash
# Build the image
docker build -t cloud-migration-tracker .

# Run the container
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
- `GET /api/v1/applications` - List applications (with filtering and pagination)
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{application_id}` - Get application details
- `PUT /api/v1/applications/{application_id}` - Update an application
- `DELETE /api/v1/applications/{application_id}` - Delete an application

### Deployments
- `GET /api/v1/deployments` - List deployments (with filtering and pagination)
- `POST /api/v1/deployments` - Create a new deployment
- `GET /api/v1/deployments/{deployment_id}` - Get deployment details
- `PUT /api/v1/deployments/{deployment_id}` - Update a deployment
- `DELETE /api/v1/deployments/{deployment_id}` - Delete a deployment
- `POST /api/v1/deployments/{deployment_id}/rollback` - Rollback a deployment

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Models

### Wave Status
- `not_started` - Wave not yet begun
- `in_progress` - Wave actively being executed
- `completed` - All applications in wave migrated
- `blocked` - Wave blocked due to issues

### Application Status
- `pending` - Awaiting migration
- `migrating` - Currently being migrated
- `validating` - Migration complete, validation in progress
- `completed` - Successfully migrated
- `failed` - Migration failed
- `rolled_back` - Rolled back to previous state

### Deployment Status
- `pending` - Deployment queued
- `running` - Deployment in progress
- `success` - Deployment completed successfully
- `failed` - Deployment failed
- `rolled_back` - Deployment rolled back

## Environment Variables

- `APP_BASE_PATH` - Optional base path for the application (e.g., `/myapp`)