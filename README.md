# Migration Tracker API

API for tracking Angular-to-React migration deployments, incidents, and rollout progress.

## Features

- **Deployments**: Track migration deployments across environments with version control, traffic percentage, and feature flags
- **Incidents**: Log and manage incidents related to deployments with severity levels and resolution tracking
- **Metrics**: Record and query performance metrics (TTI, bundle size, error rate, traffic percentage)
- **Dashboard**: Aggregated summary statistics for monitoring migration progress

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

### Using Docker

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

### Deployments
- `GET /api/v1/deployments` - List all deployments (with filtering, sorting, pagination)
- `POST /api/v1/deployments` - Create a new deployment
- `GET /api/v1/deployments/{id}` - Get deployment by ID
- `PUT /api/v1/deployments/{id}` - Update deployment
- `DELETE /api/v1/deployments/{id}` - Delete deployment
- `POST /api/v1/deployments/{id}/rollback` - Rollback a deployment

### Incidents
- `GET /api/v1/incidents` - List all incidents (with filtering, sorting, pagination)
- `POST /api/v1/incidents` - Create a new incident
- `GET /api/v1/incidents/{id}` - Get incident by ID
- `PUT /api/v1/incidents/{id}` - Update incident
- `DELETE /api/v1/incidents/{id}` - Delete incident

### Metrics
- `GET /api/v1/metrics` - List metrics (with filtering, sorting, pagination)
- `POST /api/v1/metrics` - Record a new metric
- `GET /api/v1/metrics/{id}` - Get metric by ID
- `DELETE /api/v1/metrics/{id}` - Delete metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated dashboard statistics

## Query Parameters

### Deployments
- `search` - Search by version or description
- `status` - Filter by status (pending, in_progress, completed, rolled_back, failed)
- `environment` - Filter by environment (development, staging, production)
- `sort_by` - Sort field (created_at, scheduled_at, version)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Incidents
- `search` - Search by title or incident_number
- `severity` - Filter by severity (P0, P1, P2, P3)
- `status` - Filter by status (open, investigating, mitigated, resolved, closed)
- `deployment_id` - Filter by deployment
- `sort_by` - Sort field (created_at, severity, status)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Metrics
- `deployment_id` - Filter by deployment
- `metric_type` - Filter by type (tti, bundle_size, error_rate, traffic_percentage)
- `from_date` - Start of date range (ISO 8601)
- `to_date` - End of date range (ISO 8601)
- `sort_by` - Sort field (recorded_at, metric_type)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Metric Targets

- **TTI (Time to Interactive)**: Target < 3.0 seconds
- **Bundle Size**: Target < 1.8 MB
- **Error Rate**: Target < 1% (0.01)

## Sample Data

The API starts with pre-seeded sample data including:
- 4 deployments across different environments and statuses
- 3 incidents with varying severity levels
- 5 performance metrics

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)