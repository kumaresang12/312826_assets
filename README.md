# Migration Tracker API

API for tracking Angular to React migration progress, component status, and test coverage.

## Features

- Track migration components with status and phase management
- Record and query test runs with coverage metrics
- Manage defects linked to components
- Dashboard with aggregated statistics

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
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
- `GET /api/v1/health` - Service health status

### Components
- `GET /api/v1/components` - List components with filtering and pagination
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Test Runs
- `GET /api/v1/test-runs` - List test runs with filtering
- `POST /api/v1/test-runs` - Create a new test run
- `GET /api/v1/test-runs/{id}` - Get test run by ID
- `DELETE /api/v1/test-runs/{id}` - Delete a test run

### Defects
- `GET /api/v1/defects` - List defects with filtering
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect by ID
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Query Parameters

### Components List
- `search` - Search by component name
- `status` - Filter by status (pending, in_progress, migrated, tested, deployed)
- `phase` - Filter by phase (1-4)
- `component_type` - Filter by type
- `sort_by` - Sort field (name, status, phase, created_at, updated_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Runs List
- `component_id` - Filter by component
- `test_type` - Filter by type (unit, component, integration, e2e, visual)
- `result` - Filter by result (passed, failed, skipped)
- `sort_by` - Sort field
- `order` - Sort order
- `page`, `page_size` - Pagination

### Defects List
- `search` - Search by title or description
- `component_id` - Filter by component
- `severity` - Filter by severity (critical, high, medium, low)
- `status` - Filter by status (open, in_progress, resolved, closed)
- `sort_by` - Sort field
- `order` - Sort order
- `page`, `page_size` - Pagination

## Environment Variables

- `APP_BASE_PATH` - Optional base path for reverse proxy setups

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`