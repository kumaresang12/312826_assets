# Cloud Migration Tracker API

API for tracking and managing cloud migration activities, tasks, and infrastructure components.

## Features

- **Migration Tasks**: Track migration activities across security hardening, operational readiness, dependency decoupling, and production cutover phases
- **Infrastructure Components**: Manage AWS infrastructure components including compute, database, cache, storage, network, and security resources
- **Validation Checks**: Create and execute validation checks to verify migration readiness
- **Dashboard**: View aggregated statistics and migration progress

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

The API will be available at `http://localhost:8000`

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

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all migration tasks (with filtering, sorting, pagination)
- `POST /api/v1/migration-tasks` - Create a new migration task
- `GET /api/v1/migration-tasks/{task_id}` - Get a specific migration task
- `PUT /api/v1/migration-tasks/{task_id}` - Update a migration task
- `DELETE /api/v1/migration-tasks/{task_id}` - Delete a migration task

### Infrastructure Components
- `GET /api/v1/infrastructure-components` - List all infrastructure components
- `POST /api/v1/infrastructure-components` - Create a new infrastructure component
- `GET /api/v1/infrastructure-components/{component_id}` - Get a specific component
- `PUT /api/v1/infrastructure-components/{component_id}` - Update a component
- `DELETE /api/v1/infrastructure-components/{component_id}` - Delete a component

### Validation Checks
- `GET /api/v1/validation-checks` - List all validation checks
- `POST /api/v1/validation-checks` - Create a new validation check
- `GET /api/v1/validation-checks/{check_id}` - Get a specific validation check
- `PUT /api/v1/validation-checks/{check_id}` - Update a validation check
- `DELETE /api/v1/validation-checks/{check_id}` - Delete a validation check
- `POST /api/v1/validation-checks/{check_id}/execute` - Execute a validation check

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary statistics

## Query Parameters

### Migration Tasks List
- `search` - Search by task name
- `status` - Filter by status (pending, in_progress, completed, failed, blocked)
- `phase` - Filter by phase (security_hardening, operational_readiness, dependency_decoupling, production_cutover)
- `priority` - Filter by priority (critical, high, medium, low)
- `sort_by` - Sort field (name, status, phase, priority, due_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Infrastructure Components List
- `search` - Search by component name
- `component_type` - Filter by type (compute, database, cache, storage, network, security)
- `status` - Filter by status (planned, provisioning, active, degraded, decommissioned)
- `sort_by` - Sort field (name, component_type, status, monthly_cost, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Validation Checks List
- `search` - Search by check name
- `check_type` - Filter by type (data_integrity, performance, security, functional, connectivity)
- `result` - Filter by result (passed, failed, warning, pending)
- `migration_task_id` - Filter by associated migration task
- `sort_by` - Sort field (name, check_type, result, executed_at, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`