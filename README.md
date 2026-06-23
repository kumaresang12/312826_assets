# Migration Wave Planner API

API for managing Angular-to-React migration waves, components, and test results.

## Features

- **Waves Management**: Create, update, delete, and list migration waves
- **Components Tracking**: Track components being migrated with status and complexity
- **Test Results**: Record and monitor test results for migrated components
- **Dashboard Stats**: Aggregated statistics for migration progress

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
docker build -t migration-wave-planner .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-wave-planner
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Waves
- `GET /api/v1/waves` - List all waves (with filtering/pagination)
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{wave_id}` - Get wave details
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Components
- `GET /api/v1/components` - List all components (with filtering/pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get component details
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Test Results
- `GET /api/v1/test-results` - List all test results (with filtering/pagination)
- `POST /api/v1/test-results` - Record a new test result
- `GET /api/v1/test-results/{test_result_id}` - Get test result details
- `DELETE /api/v1/test-results/{test_result_id}` - Delete a test result

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated statistics

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Wave
- Represents a migration phase/sprint
- Has status: planned, in_progress, completed, blocked
- Tracks component counts

### Component
- Represents an Angular component to be migrated
- Has complexity: low, medium, high
- Has status: pending, in_progress, testing, completed, blocked
- Tracks test coverage

### Test Result
- Records test execution for components
- Types: unit, integration, accessibility, performance
- Status: passed, failed, skipped