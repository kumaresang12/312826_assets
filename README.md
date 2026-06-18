# Apex Migration Tracker API

API for tracking Java-to-Python migration projects, test results, and hypercare incidents.

## Features

- **Migration Projects**: Track migration status, frameworks, cost savings, and metrics
- **Test Results**: Record unit, integration, performance, security, and data validation tests
- **Incidents**: Manage hypercare incidents with severity levels and resolution tracking
- **Statistics**: Get aggregated migration statistics and metrics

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
docker build -t apex-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 apex-migration-tracker
```

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Migrations
- `GET /api/v1/migrations` - List all migrations (with filtering, sorting, pagination)
- `POST /api/v1/migrations` - Create a new migration
- `GET /api/v1/migrations/stats` - Get migration statistics
- `GET /api/v1/migrations/{id}` - Get migration by ID
- `PUT /api/v1/migrations/{id}` - Update a migration
- `DELETE /api/v1/migrations/{id}` - Delete a migration

### Test Results
- `GET /api/v1/test-results` - List all test results
- `POST /api/v1/test-results` - Create a new test result
- `GET /api/v1/test-results/{id}` - Get test result by ID
- `PUT /api/v1/test-results/{id}` - Update a test result
- `DELETE /api/v1/test-results/{id}` - Delete a test result

### Incidents
- `GET /api/v1/incidents` - List all incidents
- `POST /api/v1/incidents` - Create a new incident
- `GET /api/v1/incidents/{id}` - Get incident by ID
- `PUT /api/v1/incidents/{id}` - Update an incident
- `DELETE /api/v1/incidents/{id}` - Delete an incident

## Query Parameters

### Migrations
- `search` - Search by application name (case-insensitive)
- `status` - Filter by status (pending, in_progress, testing, deployed, rolled_back)
- `migration_type` - Filter by type (automated, manual)
- `sort_by` - Sort by field (application_name, created_at, target_completion_date)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Results
- `migration_id` - Filter by migration ID
- `test_type` - Filter by type (unit, integration, performance, security, data_validation)
- `status` - Filter by status (passed, failed, running, pending)
- `sort_by` - Sort by field (executed_at, test_type, coverage_percentage)
- `order` - Sort order (asc, desc)

### Incidents
- `migration_id` - Filter by migration ID
- `severity` - Filter by severity (critical, high, medium, low)
- `status` - Filter by status (open, investigating, resolved, closed)
- `sort_by` - Sort by field (reported_at, severity, status)
- `order` - Sort order (asc, desc)

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (default: empty)

## Data Storage

This application uses in-memory storage. Data is pre-seeded with sample migration projects, test results, and incidents for demonstration purposes. Data will be reset when the application restarts.