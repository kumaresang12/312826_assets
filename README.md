# Migration Tracker API

API for tracking React TypeScript migration progress, test executions, and defect management.

## Features

- **Migration Management**: Track migration waves with progress, components count, and status
- **Test Execution Tracking**: Record test runs with results, duration, and error messages
- **Defect Management**: Track defects with severity, status, and resolution notes
- **Dashboard Statistics**: Get aggregated stats across all entities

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
- `GET /api/v1/health` - Service health status

### Migrations
- `GET /api/v1/migrations` - List all migrations (with filtering, sorting, pagination)
- `POST /api/v1/migrations` - Create a new migration
- `GET /api/v1/migrations/{migration_id}` - Get migration by ID
- `PUT /api/v1/migrations/{migration_id}` - Update a migration
- `DELETE /api/v1/migrations/{migration_id}` - Delete a migration

### Test Executions
- `GET /api/v1/test-executions` - List all test executions
- `POST /api/v1/test-executions` - Create a test execution
- `GET /api/v1/test-executions/{execution_id}` - Get test execution by ID
- `PUT /api/v1/test-executions/{execution_id}` - Update a test execution
- `DELETE /api/v1/test-executions/{execution_id}` - Delete a test execution

### Defects
- `GET /api/v1/defects` - List all defects
- `POST /api/v1/defects` - Create a defect
- `GET /api/v1/defects/{defect_id}` - Get defect by ID
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Filtering
- Migrations: `status` (planned, in_progress, testing, completed)
- Test Executions: `migration_id`, `result` (passed, failed, blocked, skipped), `test_type` (unit, integration, e2e, regression)
- Defects: `migration_id`, `severity` (critical, high, medium, low), `status` (open, in_progress, resolved, closed)

### Search
- `search` - Case-insensitive text search in relevant fields

### Sorting
- `sort_by` - Field to sort by
- `order` - Sort order (asc, desc)

### Pagination
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`