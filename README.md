# Component Migration Tracker API

API for tracking Angular to React component migration progress, test coverage, and defects.

## Features

- Track components being migrated from Angular to React
- Monitor test coverage and test runs
- Log and manage defects discovered during migration
- Dashboard summary with key metrics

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
docker build -t component-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 component-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Components
- `GET /api/v1/components` - List all components (with filtering and pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Defects
- `GET /api/v1/defects` - List all defects (with filtering and pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect by ID
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Test Runs
- `GET /api/v1/test-runs` - List all test runs (with filtering and pagination)
- `POST /api/v1/test-runs` - Create a new test run
- `GET /api/v1/test-runs/{id}` - Get test run by ID
- `PUT /api/v1/test-runs/{id}` - Update a test run
- `DELETE /api/v1/test-runs/{id}` - Delete a test run

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## Query Parameters

### Components
- `search` - Search by component name
- `component_type` - Filter by type (smart, presentational)
- `migration_status` - Filter by status (pending, in_progress, completed, testing)
- `sort_by` - Sort field (name, created_at, test_coverage, migration_status)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Defects
- `search` - Search by title or description
- `component_id` - Filter by component
- `severity` - Filter by severity (critical, high, medium, low)
- `status` - Filter by status (open, in_progress, resolved, closed)
- `sort_by` - Sort field (created_at, severity, status, title)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Runs
- `component_id` - Filter by component
- `test_type` - Filter by type (unit, integration, e2e)
- `result` - Filter by result (passed, failed, running)
- `sort_by` - Sort field (executed_at, coverage_percentage, test_type)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`