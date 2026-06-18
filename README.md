# AWS Migration Tracker API

API for tracking AWS EKS migration waves, applications, and deployment pipelines.

## Features

- **Applications**: Register and track applications for migration with criticality levels and status
- **Migration Waves**: Organize migrations into waves with planned dates and status tracking
- **Deployments**: Track deployment pipelines across environments (dev, staging, production)
- **Dashboard**: View aggregated statistics and recent deployment activity

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at http://localhost:8000

### Docker

```bash
# Build the image
docker build -t aws-migration-tracker .

# Run the container
docker run -p 8000:8000 aws-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Applications
- `GET /api/v1/applications` - List all applications (with filtering, sorting, pagination)
- `POST /api/v1/applications` - Register a new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `DELETE /api/v1/applications/{id}` - Remove application

### Migration Waves
- `GET /api/v1/waves` - List all waves
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{id}` - Get wave details with assigned applications
- `PUT /api/v1/waves/{id}` - Update wave
- `DELETE /api/v1/waves/{id}` - Delete wave (only if no applications assigned)

### Deployments
- `GET /api/v1/deployments` - List all deployments
- `POST /api/v1/deployments` - Trigger a new deployment
- `GET /api/v1/deployments/{id}` - Get deployment details
- `POST /api/v1/deployments/{id}/rollback` - Rollback a deployment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics

## Query Parameters

### Applications
- `search` - Search by name or description
- `wave_id` - Filter by migration wave
- `status` - Filter by status (pending, in_progress, migrated, failed, rolled_back)
- `criticality` - Filter by criticality (low, medium, high, critical)
- `sort_by` - Sort field (name, criticality, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (1-100)

### Waves
- `status` - Filter by status (planned, in_progress, completed, on_hold)
- `sort_by` - Sort field (name, start_date, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (1-100)

### Deployments
- `application_id` - Filter by application
- `status` - Filter by status (pending, building, deploying, succeeded, failed, rolled_back)
- `environment` - Filter by environment (dev, staging, production)
- `sort_by` - Sort field (created_at, status, environment)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (1-100)

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc