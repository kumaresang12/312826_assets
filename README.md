# Migration Tracker API

API for tracking Angular to React migration progress, test coverage, and defects.

## Features

- **Application Management**: Track applications being migrated across 4 waves
- **Defect Tracking**: Log and manage defects with priority levels (P0-P3)
- **Test Run Management**: Record test runs with coverage metrics
- **Dashboard**: Aggregated metrics and progress summary

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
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

### Applications
- `GET /api/v1/applications` - List all applications (with filtering, sorting, pagination)
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application by ID
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application

### Defects
- `GET /api/v1/defects` - List all defects (with filtering, sorting, pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect by ID
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Test Runs
- `GET /api/v1/test-runs` - List all test runs (with filtering, sorting, pagination)
- `POST /api/v1/test-runs` - Create a new test run
- `GET /api/v1/test-runs/{id}` - Get test run by ID
- `PUT /api/v1/test-runs/{id}` - Update a test run
- `DELETE /api/v1/test-runs/{id}` - Delete a test run

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated dashboard metrics

## Query Parameters

### Applications
- `search` - Search by name
- `wave` - Filter by migration wave (1-4)
- `status` - Filter by status (not_started, in_progress, testing, deployed, completed)
- `sort_by` - Sort field (name, wave, status, progress, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

### Defects
- `search` - Search by title
- `application_id` - Filter by application
- `priority` - Filter by priority (p0, p1, p2, p3)
- `status` - Filter by status (open, in_progress, resolved, closed)
- `sort_by` - Sort field (title, priority, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

### Test Runs
- `application_id` - Filter by application
- `test_type` - Filter by type (unit, integration, e2e, accessibility, performance, security)
- `result` - Filter by result (passed, failed, running)
- `sort_by` - Sort field (run_date, test_type, coverage_percentage, result)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

## Data Storage

This API uses an in-memory data store. Data will be reset when the server restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)