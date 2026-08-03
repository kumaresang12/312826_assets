# Migration Tracker API

API for tracking Angular to React migration progress, test results, and defects.

## Features

- **Component Management**: Track components being migrated from Angular to React
- **Test Results**: Record and track test results for migrated components
- **Defect Tracking**: Report and manage defects found during migration
- **Dashboard**: Get summary statistics of migration progress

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

### Health Check
- `GET /api/v1/health` - Check service health

### Components
- `GET /api/v1/components` - List all components
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Test Results
- `GET /api/v1/test-results` - List all test results
- `POST /api/v1/test-results` - Record a new test result
- `GET /api/v1/test-results/{id}` - Get test result details
- `DELETE /api/v1/test-results/{id}` - Delete a test result

### Defects
- `GET /api/v1/defects` - List all defects
- `POST /api/v1/defects` - Report a new defect
- `GET /api/v1/defects/{id}` - Get defect details
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Data Model

### Component
- Tracks individual components being migrated
- Fields: name, description, angular_path, react_path, wave, status, priority, assigned_to, notes
- Status: pending, in_progress, testing, completed, blocked
- Wave: alpha, beta, rc, ga

### Test Result
- Records test execution results for components
- Fields: component_id, test_type, result, tests_passed, tests_failed, tests_skipped, coverage, duration_seconds, error_log
- Test types: unit, integration, e2e, performance, accessibility
- Results: passed, failed, skipped

### Defect
- Tracks bugs and issues found during migration
- Fields: title, description, component_id, severity, status, steps_to_reproduce, resolution, reported_by, assigned_to
- Severity: critical, high, medium, low
- Status: open, in_progress, resolved, closed

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (useful for reverse proxy setups)

## Notes

- This application uses in-memory storage; data will be reset on restart
- Sample data is automatically seeded on startup