# Java-to-Python Migration Tracker API

API for tracking Java-to-Python application migrations, test coverage, performance benchmarks, and support incidents.

## Features

- **Application Management**: Track applications in the migration pipeline with status, priority, and test coverage metrics
- **Performance Benchmarks**: Record and compare Java vs Python performance metrics
- **Incident Tracking**: Log and manage support incidents related to migrations
- **Dashboard Statistics**: Get aggregated migration progress statistics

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
- `GET /api/v1/health` - Service health status

### Applications
- `GET /api/v1/applications` - List all applications (with filtering, sorting, pagination)
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update application
- `DELETE /api/v1/applications/{id}` - Delete application
- `GET /api/v1/applications/{id}/benchmarks` - List benchmarks for an application

### Benchmarks
- `GET /api/v1/benchmarks` - List all benchmarks (with filtering, sorting, pagination)
- `POST /api/v1/benchmarks` - Create a new benchmark
- `GET /api/v1/benchmarks/{id}` - Get benchmark details
- `DELETE /api/v1/benchmarks/{id}` - Delete benchmark

### Incidents
- `GET /api/v1/incidents` - List all incidents (with filtering, sorting, pagination)
- `POST /api/v1/incidents` - Create a new incident
- `GET /api/v1/incidents/{id}` - Get incident details
- `PUT /api/v1/incidents/{id}` - Update incident
- `DELETE /api/v1/incidents/{id}` - Delete incident

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard summary statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Application
- Tracks Java-to-Python migration status
- Statuses: `pending`, `in_progress`, `testing`, `deployed`, `rolled_back`
- Priorities: `low`, `medium`, `high`, `critical`
- Includes LOC metrics and test coverage tracking

### Benchmark
- Records performance comparisons between Java and Python implementations
- Types: `api_response`, `batch_job`, `memory_usage`, `cpu_usage`
- Auto-calculates improvement percentage and status (passed/failed/within_threshold)

### Incident
- Tracks support incidents during migration
- Severities: `low`, `medium`, `high`, `critical`
- Statuses: `open`, `investigating`, `resolved`, `closed`
- Auto-generates incident numbers (INC-0001, INC-0002, etc.)

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for reverse proxy deployments | (empty) |