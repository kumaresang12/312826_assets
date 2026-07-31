# Migration Tracker API

API for tracking Angular to React migration progress, defects, and team metrics.

## Features

- **Component Tracking**: Track components being migrated with status, phase, complexity, and time estimates
- **Defect Management**: Log and track defects found during migration with priority levels
- **Metrics Recording**: Record and monitor test coverage, performance, build time, and error rates
- **Dashboard Summary**: Get aggregated statistics for migration progress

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

3. Access the API at http://localhost:8000

### Docker

1. Build the image:
```bash
docker build -t migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Components
- `GET /api/v1/components` - List all components (supports search, filter, sort, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Defects
- `GET /api/v1/defects` - List all defects (supports search, filter, sort, pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect by ID
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Metrics
- `GET /api/v1/metrics` - List all metrics (supports filter by type and date range)
- `POST /api/v1/metrics` - Record a new metric
- `GET /api/v1/metrics/{id}` - Get metric by ID
- `DELETE /api/v1/metrics/{id}` - Delete a metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## Data Models

### Component Status
- `not_started` - Migration not yet begun
- `in_progress` - Currently being migrated
- `testing` - Migration complete, under testing
- `completed` - Fully migrated and tested

### Migration Phases
- `foundation` - Core infrastructure and setup
- `pilot` - Initial pilot components
- `core_features` - Main application features
- `complex_features` - Advanced functionality
- `optimization` - Performance tuning and polish

### Defect Priority
- `P0` - Critical, blocking
- `P1` - High priority
- `P2` - Medium priority
- `P3` - Low priority

### Metric Types
- `test_coverage` - Code test coverage percentage
- `performance` - Performance score
- `build_time` - Build duration
- `error_rate` - Error rate percentage

## Interactive Documentation

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc