# Migration Tracker API

API for tracking Angular to React migration progress across components and waves.

## Features

- **Wave Management**: Create and manage migration waves with target dates and coverage goals
- **Component Tracking**: Track individual component migration status, complexity, and test coverage
- **Quality Gates**: Define and monitor quality thresholds for each wave
- **Dashboard Stats**: View overall migration progress and statistics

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

Build and run with Docker:

```bash
docker build -t migration-tracker-api .
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Waves
- `GET /api/v1/waves` - List all migration waves
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{wave_id}` - Get wave details
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Components
- `GET /api/v1/components` - List components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get component details
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Quality Gates
- `GET /api/v1/quality-gates` - List quality gates
- `POST /api/v1/quality-gates` - Create a new quality gate
- `GET /api/v1/quality-gates/{gate_id}` - Get quality gate details
- `PUT /api/v1/quality-gates/{gate_id}` - Update a quality gate
- `DELETE /api/v1/quality-gates/{gate_id}` - Delete a quality gate

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Wave
Represents a migration wave with:
- Wave number (1-10)
- Name and description
- Start and end dates
- Status (planned, in_progress, completed, blocked)
- Target and actual coverage percentages

### Component
Tracks individual components being migrated:
- Name, description, and file paths
- Complexity level (low, medium, high, critical)
- Migration status (pending, in_progress, migrated, verified, rollback)
- Priority score and test coverage

### Quality Gate
Defines quality thresholds:
- Metric type (test_coverage, performance_lcp, bundle_size, e2e_pass_rate)
- Threshold and current value
- Auto-computed pass/fail status

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes