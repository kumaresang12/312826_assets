# Migration Tracker API

API for tracking Angular-to-React migration progress, component migrations, and quality metrics.

## Features

- Track migration components with status, phase, and complexity
- Record test runs with coverage and pass/fail metrics
- Store quality metrics (Lighthouse scores, bundle sizes, coverage, performance)
- Dashboard summary for migration progress overview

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
- `GET /api/v1/health` - Service health check

### Components
- `GET /api/v1/components` - List all components (with filtering and pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update component
- `DELETE /api/v1/components/{id}` - Delete component

### Test Runs
- `GET /api/v1/test-runs` - List all test runs (with filtering and pagination)
- `POST /api/v1/test-runs` - Create a new test run
- `GET /api/v1/test-runs/{id}` - Get test run by ID
- `PUT /api/v1/test-runs/{id}` - Update test run
- `DELETE /api/v1/test-runs/{id}` - Delete test run

### Quality Metrics
- `GET /api/v1/quality-metrics` - List all quality metrics (with filtering and pagination)
- `POST /api/v1/quality-metrics` - Create a new quality metric
- `GET /api/v1/quality-metrics/{id}` - Get quality metric by ID
- `DELETE /api/v1/quality-metrics/{id}` - Delete quality metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary statistics

## Query Parameters

### Components
- `search` - Search by component name
- `status` - Filter by status (pending, in_progress, migrated, verified)
- `phase` - Filter by phase (phase_1, phase_2, phase_3, phase_4)
- `complexity` - Filter by complexity (low, medium, high)
- `sort_by` - Sort field (name, status, phase, complexity, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Runs
- `component_id` - Filter by component
- `status` - Filter by status (pending, running, passed, failed)
- `test_type` - Filter by test type (unit, integration, e2e)
- `sort_by` - Sort field (run_date, status, coverage_percent)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Quality Metrics
- `component_id` - Filter by component
- `metric_type` - Filter by type (lighthouse, bundle_size, coverage, performance)
- `sort_by` - Sort field (recorded_at, metric_type, value)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional, for reverse proxy setups)

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`