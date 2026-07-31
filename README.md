# Migration Tracker API

API for tracking Angular to React migration progress, component status, and test coverage.

## Features

- **Component Management**: Track components being migrated from Angular to React
- **Test Results**: Record and monitor test coverage and results
- **Defect Tracking**: Log and manage defects found during migration
- **Dashboard Statistics**: View overall migration progress and health metrics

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

The API will be available at `http://localhost:8000`.

### Using Docker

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
- `GET /api/v1/components/{component_id}` - Get component details
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Test Results
- `GET /api/v1/test-results` - List test results (with filtering and pagination)
- `POST /api/v1/test-results` - Create a new test result
- `GET /api/v1/test-results/{test_result_id}` - Get test result details
- `DELETE /api/v1/test-results/{test_result_id}` - Delete a test result

### Defects
- `GET /api/v1/defects` - List defects (with filtering and pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{defect_id}` - Get defect details
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Component
- Tracks individual components being migrated
- Fields: name, description, angular_path, react_path, wave, status, complexity, assignee, notes

### Test Result
- Records test execution results for components
- Fields: component_id, test_type, tests_total, tests_passed, tests_failed, coverage, passed, run_at, notes

### Defect
- Tracks defects found during migration
- Fields: title, description, component_id, severity, status, assignee, steps_to_reproduce, expected_behavior, actual_behavior, resolution

## Enums

### Component Status
- `pending` - Not yet started
- `in_progress` - Currently being migrated
- `migrated` - Migration complete
- `tested` - Testing complete
- `deployed` - Deployed to production

### Migration Wave
- `foundation` - Foundation components
- `core_migration` - Core migration phase
- `feature_parity` - Feature parity phase
- `optimization` - Optimization phase
- `launch_prep` - Launch preparation

### Test Type
- `unit` - Unit tests
- `integration` - Integration tests
- `e2e` - End-to-end tests
- `visual` - Visual regression tests
- `accessibility` - Accessibility tests

### Defect Severity
- `critical` - Critical severity
- `major` - Major severity
- `minor` - Minor severity
- `trivial` - Trivial severity

### Defect Status
- `open` - Open defect
- `in_progress` - Being worked on
- `resolved` - Resolution implemented
- `closed` - Verified and closed