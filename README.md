# Migration Tracker API

API for tracking Angular to React migration progress, managing migration tasks, and monitoring deployment status.

## Features

- **Migration Tasks**: Create, read, update, and delete migration tasks with filtering, sorting, and pagination
- **Deployments**: Track deployment status across development, staging, and production environments
- **Quality Metrics**: Record and monitor quality metrics including test coverage, Lighthouse scores, bundle size, TTI, and error rates
- **Dashboard**: Get aggregated summary statistics for migration progress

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
- `GET /api/v1/health` - Health check endpoint

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all migration tasks
- `POST /api/v1/migration-tasks` - Create a new migration task
- `GET /api/v1/migration-tasks/{task_id}` - Get a migration task by ID
- `PUT /api/v1/migration-tasks/{task_id}` - Update a migration task
- `DELETE /api/v1/migration-tasks/{task_id}` - Delete a migration task

### Deployments
- `GET /api/v1/deployments` - List all deployments
- `POST /api/v1/deployments` - Create a new deployment
- `GET /api/v1/deployments/{deployment_id}` - Get a deployment by ID
- `PUT /api/v1/deployments/{deployment_id}` - Update a deployment
- `DELETE /api/v1/deployments/{deployment_id}` - Delete a deployment

### Quality Metrics
- `GET /api/v1/quality-metrics` - List all quality metrics
- `POST /api/v1/quality-metrics` - Record a new quality metric
- `GET /api/v1/quality-metrics/{metric_id}` - Get a quality metric by ID
- `PUT /api/v1/quality-metrics/{metric_id}` - Update a quality metric
- `DELETE /api/v1/quality-metrics/{metric_id}` - Delete a quality metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## Query Parameters

### Migration Tasks List
- `search` - Search by task name or description
- `status` - Filter by status (pending, in_progress, completed, blocked)
- `sprint` - Filter by sprint number (1-12)
- `priority` - Filter by priority (low, medium, high, critical)
- `sort_by` - Sort field (name, sprint, priority, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Deployments List
- `search` - Search by version or notes
- `status` - Filter by status (scheduled, in_progress, completed, rolled_back, failed)
- `environment` - Filter by environment (development, staging, production)
- `sort_by` - Sort field (version, environment, status, rollout_percentage, deployed_at, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Quality Metrics List
- `metric_type` - Filter by metric type (test_coverage, lighthouse_score, bundle_size, tti, error_rate)
- `sort_by` - Sort field (metric_type, current_value, target_value, recorded_at, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`