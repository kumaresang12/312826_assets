# Migration Tracker API

API for tracking Angular to React migration progress, test coverage, and quality metrics.

## Features

- **Component Management**: Track migration components with status, wave assignments, and story points
- **Test Run Tracking**: Record and monitor test execution results across unit, integration, e2e, visual, and accessibility tests
- **Quality Metrics**: Track Lighthouse scores, bundle sizes, code coverage, and accessibility metrics
- **Dashboard Summary**: Get aggregated statistics for migration progress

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
docker build -t migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Components
- `GET /api/v1/components` - List all components (with search, filter, sort, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Test Runs
- `GET /api/v1/test-runs` - List all test runs (with filters)
- `POST /api/v1/test-runs` - Create a new test run
- `GET /api/v1/test-runs/{id}` - Get test run by ID
- `DELETE /api/v1/test-runs/{id}` - Delete a test run

### Quality Metrics
- `GET /api/v1/quality-metrics` - List all quality metrics (with filters)
- `POST /api/v1/quality-metrics` - Create a new quality metric
- `GET /api/v1/quality-metrics/{id}` - Get quality metric by ID
- `DELETE /api/v1/quality-metrics/{id}` - Delete a quality metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated migration statistics

## Query Parameters

### Components List
- `search` - Search by component name
- `status` - Filter by status (pending, in_progress, completed, blocked)
- `wave` - Filter by wave (wave_1, wave_2, wave_3, wave_4)
- `sort_by` - Sort field (name, story_points, created_at, priority)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Runs List
- `component_id` - Filter by component
- `test_type` - Filter by type (unit, integration, e2e, visual, accessibility)
- `result` - Filter by result (passed, failed, skipped)
- `sort_by` - Sort field (executed_at, coverage_percentage, duration_seconds)
- `order` - Sort order (asc, desc)

### Quality Metrics List
- `component_id` - Filter by component
- `metric_type` - Filter by type (lighthouse, bundle_size, coverage, accessibility)
- `sort_by` - Sort field (recorded_at, score)
- `order` - Sort order (asc, desc)

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data is seeded with sample migration components, test runs, and quality metrics on startup. Data will be reset when the server restarts.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/myapp`)