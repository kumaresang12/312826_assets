# Migration Tracker API

API for tracking Angular to React migration progress, components, and test coverage.

## Features

- Track migration components with status, priority, and wave assignment
- Record test results (unit, integration, e2e, performance, accessibility)
- Manage migration incidents and issues
- Dashboard summary with migration progress statistics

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
- `GET /api/v1/health` - Service health status

### Components
- `GET /api/v1/components` - List components with filtering and pagination
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Test Results
- `GET /api/v1/test-results` - List test results with filtering
- `POST /api/v1/test-results` - Record a new test result
- `GET /api/v1/test-results/{id}` - Get test result by ID
- `DELETE /api/v1/test-results/{id}` - Delete a test result

### Incidents
- `GET /api/v1/incidents` - List incidents with filtering
- `POST /api/v1/incidents` - Report a new incident
- `GET /api/v1/incidents/{id}` - Get incident by ID
- `PUT /api/v1/incidents/{id}` - Update an incident
- `DELETE /api/v1/incidents/{id}` - Delete an incident

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Query Parameters

### Components List
- `search` - Search by component name
- `status` - Filter by status (pending, in_progress, migrated, tested, deployed)
- `wave` - Filter by wave number (1-4)
- `priority` - Filter by priority (critical, high, medium, low)
- `sort_by` - Sort field (name, status, wave, priority, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Results List
- `component_id` - Filter by component
- `test_type` - Filter by type (unit, integration, e2e, performance, accessibility)
- `status` - Filter by status (passed, failed, skipped)
- `sort_by` - Sort field (run_date, test_type, coverage_percent)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

### Incidents List
- `search` - Search by title or description
- `severity` - Filter by severity (critical, major, minor, trivial)
- `status` - Filter by status (open, investigating, resolved, closed)
- `component_id` - Filter by related component
- `sort_by` - Sort field (reported_at, severity, status)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

## Data Storage

This API uses in-memory storage. Data persists for the lifetime of the process but is reset on restart. Sample data is seeded automatically on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (useful for reverse proxy setups)