# Migration Tracker API

API for tracking Angular-to-React migration progress, managing migration waves, and monitoring quality metrics.

## Features

- **Module Management**: Track migration status of individual modules across 4 migration waves
- **Quality Metrics**: Record and monitor test coverage, performance, accessibility, and bundle size
- **Incident Tracking**: Log and manage migration-related incidents with priority levels
- **Dashboard**: Get aggregate statistics on migration progress

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`.

### Using Docker

```bash
# Build the image
docker build -t migration-tracker-api .

# Run the container
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module details
- `PUT /api/v1/modules/{module_id}` - Update module
- `DELETE /api/v1/modules/{module_id}` - Delete module

### Quality Metrics
- `GET /api/v1/quality-metrics` - List quality metrics
- `POST /api/v1/quality-metrics` - Record a new quality metric
- `GET /api/v1/quality-metrics/{metric_id}` - Get metric details
- `PUT /api/v1/quality-metrics/{metric_id}` - Update metric
- `DELETE /api/v1/quality-metrics/{metric_id}` - Delete metric

### Incidents
- `GET /api/v1/incidents` - List incidents (with filtering, sorting, pagination)
- `POST /api/v1/incidents` - Create a new incident
- `GET /api/v1/incidents/{incident_id}` - Get incident details
- `PUT /api/v1/incidents/{incident_id}` - Update incident
- `DELETE /api/v1/incidents/{incident_id}` - Delete incident

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration progress summary

## Module Statuses

- `pending` - Not yet started
- `in_progress` - Migration underway
- `testing` - In testing phase
- `completed` - Successfully migrated
- `blocked` - Blocked by dependencies or issues

## Migration Waves

- **Wave 1**: Critical path modules
- **Wave 2**: High-priority modules
- **Wave 3**: Medium-priority modules
- **Wave 4**: Low-priority modules

## Incident Priorities

- **P0**: Critical - 4 hour SLA
- **P1**: High - 24 hour SLA
- **P2**: Medium
- **P3**: Low

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This API uses in-memory storage. Data is seeded with sample records on startup and will be reset when the server restarts.