# Migration Tracker API

API for tracking Angular to React migration waves, defects, and test coverage metrics.

## Features

- **Wave Management**: Track migration waves with status, progress, and target coverage
- **Defect Tracking**: Log and monitor defects across waves with severity levels
- **Metrics Recording**: Record and analyze test coverage and performance metrics
- **Dashboard Summary**: Get aggregated statistics across all entities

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

### Defects
- `GET /api/v1/defects` - List all defects (with filtering and pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{defect_id}` - Get defect details
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Metrics
- `GET /api/v1/metrics` - List all metrics (with filtering and pagination)
- `POST /api/v1/metrics` - Record a new metric
- `GET /api/v1/metrics/{metric_id}` - Get metric details
- `DELETE /api/v1/metrics/{metric_id}` - Delete a metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated dashboard statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Wave
- Status: `planned`, `in_progress`, `completed`, `blocked`
- Wave numbers: 1-10

### Defect
- Severity: `P0`, `P1`, `P2`, `P3`
- Status: `open`, `in_progress`, `resolved`, `closed`
- Auto-generated defect number format: `DEF-NNNN`

### Metric Types
- `unit_coverage` - Unit test coverage percentage
- `e2e_coverage` - End-to-end test coverage percentage
- `lighthouse_score` - Google Lighthouse performance score
- `bundle_size` - JavaScript bundle size in KB
- `load_time` - Page load time in seconds

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |