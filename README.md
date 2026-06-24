# Migration Tracker API

API for tracking PHP-to-Python migration projects, modules, test coverage, and incidents.

## Features

- **Module Management**: Track migration modules with status, priority, and test coverage
- **Test Runs**: Record and monitor test execution results across unit, integration, performance, and security tests
- **Incident Tracking**: Log and manage migration-related incidents with severity levels
- **Dashboard Statistics**: Get real-time overview of migration progress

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
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module details
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Test Runs
- `GET /api/v1/test-runs` - List all test runs
- `POST /api/v1/test-runs` - Create a new test run
- `GET /api/v1/test-runs/{test_run_id}` - Get test run details
- `PUT /api/v1/test-runs/{test_run_id}` - Update a test run
- `DELETE /api/v1/test-runs/{test_run_id}` - Delete a test run

### Incidents
- `GET /api/v1/incidents` - List all incidents
- `POST /api/v1/incidents` - Create a new incident
- `GET /api/v1/incidents/{incident_id}` - Get incident details
- `PUT /api/v1/incidents/{incident_id}` - Update an incident
- `DELETE /api/v1/incidents/{incident_id}` - Delete an incident

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Modules
- `search` - Search by module name
- `status` - Filter by status (pending, in_progress, testing, deployed, rollback)
- `priority` - Filter by priority (critical, high, medium, low)
- `sort_by` - Sort field (name, status, priority, test_coverage, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Runs
- `module_id` - Filter by module
- `test_type` - Filter by type (unit, integration, performance, security)
- `result` - Filter by result (passed, failed, running)
- `sort_by` - Sort field (executed_at, coverage_percentage, test_type)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

### Incidents
- `module_id` - Filter by module
- `severity` - Filter by severity (P1, P2, P3, P4)
- `status` - Filter by status (open, investigating, resolved, closed)
- `search` - Search by title
- `sort_by` - Sort field (created_at, severity, status, resolved_at)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

## Data Model

### Module
- Tracks a PHP module being migrated to Python
- Statuses: pending → in_progress → testing → deployed (or rollback)
- Priorities: critical, high, medium, low

### Test Run
- Records test execution for a module
- Types: unit, integration, performance, security
- Results: running, passed, failed

### Incident
- Tracks issues discovered during migration
- Severities: P1 (critical), P2 (high), P3 (medium), P4 (low)
- Statuses: open → investigating → resolved → closed

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`