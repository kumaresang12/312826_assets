# Migration Tracker API

API for tracking Angular to React migration progress, test results, and incidents.

## Features

- **Component Tracking**: Track migration components with status, phase, and priority
- **Test Results**: Record and query test results across different test types
- **Incident Management**: Report and track incidents related to migration
- **Dashboard Stats**: Get aggregated statistics for migration progress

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
- `GET /api/v1/health` - Check service health

### Components
- `GET /api/v1/components` - List all components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Test Results
- `GET /api/v1/test-results` - List all test results (with filtering, sorting, pagination)
- `POST /api/v1/test-results` - Record a new test result
- `GET /api/v1/test-results/{id}` - Get test result by ID
- `DELETE /api/v1/test-results/{id}` - Delete a test result

### Incidents
- `GET /api/v1/incidents` - List all incidents (with filtering, sorting, pagination)
- `POST /api/v1/incidents` - Report a new incident
- `GET /api/v1/incidents/{id}` - Get incident by ID
- `PUT /api/v1/incidents/{id}` - Update an incident
- `DELETE /api/v1/incidents/{id}` - Delete an incident

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

## Query Parameters

### Components List
- `search` - Search by name
- `status` - Filter by status (pending, in_progress, testing, completed, rolled_back)
- `phase` - Filter by phase (foundation, pilot, parallel_runtime, cutover)
- `sort_by` - Sort field (name, status, phase, priority, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Results List
- `component_id` - Filter by component ID
- `test_type` - Filter by test type (unit, integration, e2e, visual, accessibility)
- `passed` - Filter by pass/fail status
- `sort_by` - Sort field (run_date, test_type, coverage_percent)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Incidents List
- `search` - Search by title
- `component_id` - Filter by component ID
- `severity` - Filter by severity (P0, P1, P2, P3)
- `status` - Filter by status (open, investigating, resolved, closed)
- `sort_by` - Sort field (reported_at, severity, status)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`