# Migration Tracker API

API for tracking Angular to React migration progress, managing migration waves, components, and test coverage metrics.

## Features

- **Wave Management**: Create, update, and track migration waves with start/end dates and status
- **Component Tracking**: Track individual components being migrated with complexity and status
- **Test Results**: Record and monitor test coverage for migrated components
- **Dashboard**: Get summary statistics on overall migration progress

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

### Waves
- `GET /api/v1/waves` - List all migration waves (supports filtering, sorting, pagination)
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{wave_id}` - Get wave details
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Components
- `GET /api/v1/components` - List all components (supports search, filtering, sorting, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get component details
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Test Results
- `GET /api/v1/test-results` - List all test results (supports filtering, sorting, pagination)
- `POST /api/v1/test-results` - Record a new test result
- `GET /api/v1/test-results/{test_result_id}` - Get test result details
- `DELETE /api/v1/test-results/{test_result_id}` - Delete a test result

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration progress summary statistics

## Data Models

### Wave Statuses
- `planned` - Wave is scheduled but not started
- `in_progress` - Wave is currently being worked on
- `completed` - Wave has been fully completed
- `blocked` - Wave is blocked by dependencies or issues

### Component Statuses
- `pending` - Component not yet started
- `in_progress` - Component migration in progress
- `migrated` - Component has been migrated
- `testing` - Component is under testing
- `verified` - Component has been verified and approved

### Complexity Levels
- `low` - Simple component with minimal dependencies
- `medium` - Moderate complexity with some dependencies
- `high` - Complex component with significant dependencies

### Test Types
- `unit` - Unit tests
- `integration` - Integration tests
- `e2e` - End-to-end tests
- `visual` - Visual regression tests

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`