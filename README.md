# Migration Tracker API

API for tracking Angular-to-React migration phases, features, and quality metrics.

## Features

- Track migration phases with progress and target metrics
- Manage features to migrate with complexity and status tracking
- Record quality metrics over time (Lighthouse scores, test coverage, accessibility)
- Dashboard summary with aggregated statistics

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

### Phases
- `GET /api/v1/phases` - List all migration phases
- `POST /api/v1/phases` - Create a new phase
- `GET /api/v1/phases/{phase_id}` - Get phase details
- `PUT /api/v1/phases/{phase_id}` - Update a phase
- `DELETE /api/v1/phases/{phase_id}` - Delete a phase

### Features
- `GET /api/v1/features` - List features (with pagination and filters)
- `POST /api/v1/features` - Create a new feature
- `GET /api/v1/features/{feature_id}` - Get feature details
- `PUT /api/v1/features/{feature_id}` - Update a feature
- `DELETE /api/v1/features/{feature_id}` - Delete a feature

### Quality Metrics
- `GET /api/v1/quality-metrics` - List quality metrics (with pagination and filters)
- `POST /api/v1/quality-metrics` - Record a new quality metric
- `GET /api/v1/quality-metrics/{metric_id}` - Get metric details
- `PUT /api/v1/quality-metrics/{metric_id}` - Update a metric
- `DELETE /api/v1/quality-metrics/{metric_id}` - Delete a metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated dashboard statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/app`)

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.