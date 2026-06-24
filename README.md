# Migration Management System API

API for managing C++ to Python migration waves, applications, and quality metrics.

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

Or with uvicorn directly:
```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

3. Access the API:
- API Base URL: http://localhost:8000/api/v1
- Health Check: http://localhost:8000/api/v1/health
- API Documentation: http://localhost:8000/docs

### Docker

1. Build the image:
```bash
docker build -t migration-management-system .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-management-system
```

## API Endpoints

### Waves
- `GET /api/v1/waves` - List all migration waves
- `POST /api/v1/waves` - Create a new migration wave
- `GET /api/v1/waves/{wave_id}` - Get a specific wave
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Applications
- `GET /api/v1/applications` - List all applications
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{application_id}` - Get a specific application
- `PUT /api/v1/applications/{application_id}` - Update an application
- `DELETE /api/v1/applications/{application_id}` - Delete an application

### Quality Metrics
- `GET /api/v1/quality-metrics` - List all quality metrics
- `POST /api/v1/quality-metrics` - Record a new quality metric
- `GET /api/v1/quality-metrics/{metric_id}` - Get a specific metric
- `PUT /api/v1/quality-metrics/{metric_id}` - Update a metric
- `DELETE /api/v1/quality-metrics/{metric_id}` - Delete a metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## Data Model

### Wave
Represents a migration phase with a sequence number, date range, and status.

### Application
Represents a C++ application being migrated, with complexity rating and quality metrics.

### Quality Metric
Point-in-time quality measurements for an application with gate status computation.

## Quality Gate Rules

A quality gate is considered **passed** when:
- Test coverage >= 85%
- Critical defects = 0
- Security issues = 0 (or null)
- Performance variance between -15% and +15% (or null)

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (default: empty)