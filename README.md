# Migration Tracker API

API for tracking Angular to React migration progress, test results, and incidents.

## Features

- **Modules**: Track migration modules with status, phase, priority, and progress
- **Test Results**: Record and query test execution results including coverage and performance metrics
- **Incidents**: Report and manage migration-related incidents with severity levels
- **Dashboard**: Aggregate statistics for migration progress overview

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t migration-tracker-api .

# Run the container
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module by ID
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Test Results
- `GET /api/v1/test-results` - List all test results (with filtering, sorting, pagination)
- `POST /api/v1/test-results` - Record a new test result
- `GET /api/v1/test-results/{test_result_id}` - Get test result by ID
- `DELETE /api/v1/test-results/{test_result_id}` - Delete a test result

### Incidents
- `GET /api/v1/incidents` - List all incidents (with filtering, sorting, pagination)
- `POST /api/v1/incidents` - Report a new incident
- `GET /api/v1/incidents/{incident_id}` - Get incident by ID
- `PUT /api/v1/incidents/{incident_id}` - Update an incident
- `DELETE /api/v1/incidents/{incident_id}` - Delete an incident

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Modules List
- `search` - Search by module name
- `status` - Filter by status (pending, in_progress, testing, completed, blocked)
- `phase` - Filter by phase (foundation, module_migration, feature_completion, optimization, stabilization)
- `sort_by` - Sort field (name, status, priority, progress_percent, target_completion_date)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Results List
- `module_id` - Filter by module
- `test_type` - Filter by test type (unit, integration, e2e, visual, performance, accessibility, security)
- `passed` - Filter by pass/fail status
- `sort_by` - Sort field (run_date, test_type, coverage_percent)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Incidents List
- `search` - Search by title or description
- `module_id` - Filter by module
- `severity` - Filter by severity (p0, p1, p2, p3)
- `status` - Filter by status (open, investigating, resolved, closed)
- `sort_by` - Sort field (reported_at, severity, status, title)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/myapp`)

## Data Storage

This API uses an in-memory data store. Data will be reset when the server restarts. Sample data is automatically seeded on startup.

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`