# ECS Fargate Deployment Manager API

API for managing ECS Fargate production services, deployments, and health monitoring.

## Features

- **Services Management**: Register, update, and delete ECS Fargate services
- **Deployments**: Trigger standard, canary, or blue-green deployments
- **Health Monitoring**: Track service health check history
- **Dashboard Stats**: Aggregate statistics for monitoring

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
docker build -t ecs-fargate-manager .
```

2. Run the container:
```bash
docker run -p 8000:8000 ecs-fargate-manager
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check endpoint

### Services
- `GET /api/v1/services` - List all services (with filtering, sorting, pagination)
- `POST /api/v1/services` - Create a new service
- `GET /api/v1/services/{service_id}` - Get service details
- `PUT /api/v1/services/{service_id}` - Update service configuration
- `DELETE /api/v1/services/{service_id}` - Delete a service

### Deployments
- `GET /api/v1/deployments` - List all deployments
- `POST /api/v1/deployments` - Trigger a new deployment
- `GET /api/v1/deployments/{deployment_id}` - Get deployment details
- `POST /api/v1/deployments/{deployment_id}/rollback` - Rollback deployment
- `POST /api/v1/deployments/{deployment_id}/promote` - Promote canary to stable

### Health Checks
- `GET /api/v1/health-checks` - List health check history
- `POST /api/v1/health-checks` - Record a health check result
- `GET /api/v1/health-checks/{health_check_id}` - Get health check details
- `DELETE /api/v1/health-checks/{health_check_id}` - Delete health check record

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregate statistics

## Query Parameters

### List Services
- `search` - Search by service name
- `status` - Filter by status (running, stopped, deploying, failed)
- `availability_zone` - Filter by AZ (us-east-1a, us-east-1b, us-east-1c)
- `sort_by` - Sort field (name, status, task_count, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### List Deployments
- `service_id` - Filter by service
- `status` - Filter by status (pending, in_progress, canary, stable, rolled_back, failed)
- `deployment_type` - Filter by type (standard, canary, blue_green)
- `sort_by` - Sort field (created_at, status, service_name)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

### List Health Checks
- `service_id` - Filter by service
- `status` - Filter by status (healthy, unhealthy, unknown)
- `sort_by` - Sort field (checked_at, status)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

## Environment Variables

- `APP_BASE_PATH` - Optional base path for reverse proxy setups

## API Documentation

When the server is running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`