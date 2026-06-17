# Migration Tracker API

API for tracking React to Angular component migration progress, performance metrics, and quality gates.

## Features

- Track component migration status (pending, in_progress, migrated, verified)
- Record performance metrics (FCP, LCP, bundle size, accessibility score, test coverage)
- Manage quality gates with pass/fail tracking
- Dashboard summary with aggregated statistics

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

### Components
- `GET /api/v1/components` - List all components (with filtering and pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Metrics
- `GET /api/v1/metrics` - List performance metrics
- `POST /api/v1/metrics` - Record a new metric
- `GET /api/v1/metrics/{id}` - Get metric by ID
- `DELETE /api/v1/metrics/{id}` - Delete a metric

### Quality Gates
- `GET /api/v1/quality-gates` - List quality gate results
- `POST /api/v1/quality-gates` - Record a quality gate check
- `GET /api/v1/quality-gates/{id}` - Get quality gate by ID
- `DELETE /api/v1/quality-gates/{id}` - Delete a quality gate

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

### Health
- `GET /api/v1/health` - Health check endpoint

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This API uses in-memory storage. Data is pre-seeded with sample components, metrics, and quality gates on startup. Data will be reset when the server restarts.

## Query Parameters

### Components List
- `search` - Search by component name
- `status` - Filter by status (pending, in_progress, migrated, verified)
- `priority` - Filter by priority (critical, high, medium, low)
- `sort_by` - Sort field (name, status, priority, created_at, updated_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Metrics List
- `component_id` - Filter by component UUID
- `metric_type` - Filter by type (fcp, lcp, bundle_size, a11y_score, test_coverage)
- `from_date` - Start date filter (YYYY-MM-DD)
- `to_date` - End date filter (YYYY-MM-DD)

### Quality Gates List
- `component_id` - Filter by component UUID
- `gate_type` - Filter by type (performance, accessibility, test_coverage, bundle_size)
- `passed` - Filter by pass/fail status (true/false)