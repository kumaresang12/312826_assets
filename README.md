# Migration Tracker API

API for tracking Angular-to-React migration waves, components, and quality metrics.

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

Or using uvicorn directly:
```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

3. Access the API at `http://localhost:8000/api/v1`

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

### Waves
- `GET /api/v1/waves` - List all migration waves
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{wave_id}` - Get wave by ID
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Components
- `GET /api/v1/components` - List components (with filtering and pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get component by ID
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Quality Metrics
- `GET /api/v1/quality-metrics` - List quality metrics
- `POST /api/v1/quality-metrics` - Record a quality metric
- `GET /api/v1/quality-metrics/{metric_id}` - Get quality metric by ID
- `DELETE /api/v1/quality-metrics/{metric_id}` - Delete a quality metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Quality Gate Thresholds

Components must meet these thresholds to pass quality gates:

| Metric | Threshold |
|--------|-----------|
| Test Coverage (Tier 1) | ≥ 85% |
| Test Coverage (Tier 2) | ≥ 80% |
| Test Coverage (Tier 3) | ≥ 75% |
| LCP | ≤ 2500ms |
| FID | ≤ 100ms |
| CLS | ≤ 0.1 |
| Accessibility Score | ≥ 95 |

## Data Storage

This application uses an in-memory data store. Data will be reset when the server restarts. Sample data is seeded automatically on startup.