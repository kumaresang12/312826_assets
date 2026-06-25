# Migration Tracker API

API for tracking Angular to Vue.js migration waves, components, and test results.

## Features

- Track applications in the migration program with tier-based prioritization
- Manage components being migrated with pattern and status tracking
- Record and analyze test results for migrated components
- Dashboard statistics for migration progress overview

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

The API will be available at `http://localhost:8000`.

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

### Applications
- `GET /api/v1/applications` - List all applications
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application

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

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Application
- Tracks applications in the migration program
- Tier-based prioritization (1, 2, 3)
- Status tracking (not_started, in_progress, completed, blocked)
- Performance targets (bundle size, TTI)

### Component
- Tracks individual components being migrated
- Migration patterns: direct_port, smart_composable, state_migration, incremental
- Migration status: pending, in_progress, migrated, validated
- Complexity levels: low, medium, high

### Test Result
- Records test execution results for components
- Test types: unit, component, integration, e2e
- Coverage tracking and pass/fail status