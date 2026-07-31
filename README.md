# Migration Tracker API

API for tracking Angular to React migration progress, components, and quality metrics.

## Features

- Track migration components with status, wave, and complexity
- Record test runs with coverage metrics
- Manage defects linked to components
- Dashboard statistics for migration progress overview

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

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Components
- `GET /api/v1/components` - List components with filtering and pagination
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Test Runs
- `GET /api/v1/test-runs` - List test runs with filtering and pagination
- `POST /api/v1/test-runs` - Create a new test run
- `GET /api/v1/test-runs/{id}` - Get test run by ID
- `PUT /api/v1/test-runs/{id}` - Update a test run
- `DELETE /api/v1/test-runs/{id}` - Delete a test run

### Defects
- `GET /api/v1/defects` - List defects with filtering and pagination
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect by ID
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated migration statistics

## Data Model

### Component
- Tracks Angular components being migrated to React
- Fields: name, description, angular_path, react_path, status, wave, complexity, assigned_developer, estimated_hours, actual_hours, notes

### Test Run
- Records test execution results for components
- Fields: component_id, test_type, result, coverage_percent, tests_passed, tests_failed, tests_skipped, duration_seconds, run_date, error_log

### Defect
- Tracks bugs and issues found during migration
- Fields: component_id, title, description, severity (p0-p3), status, assigned_to, root_cause, resolution

## Environment Variables

- `APP_BASE_PATH` - Optional base path for reverse proxy setups