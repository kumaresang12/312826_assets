# Migration Tracker API

API for tracking Angular-to-React migration phases, modules, and defects.

## Features

- Track migration modules with status, phase, and traffic percentage
- Log and manage defects associated with modules
- Record quality metrics (test coverage, Lighthouse scores, bundle size, etc.)
- Dashboard summary with aggregated statistics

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
- `GET /api/v1/health` - Check API health status

### Modules
- `GET /api/v1/modules` - List all modules (supports filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module by ID
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Defects
- `GET /api/v1/defects` - List all defects (supports filtering, sorting, pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{defect_id}` - Get defect by ID
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Quality Metrics
- `GET /api/v1/quality-metrics` - List all quality metrics
- `POST /api/v1/quality-metrics` - Record a quality metric
- `GET /api/v1/quality-metrics/{metric_id}` - Get metric by ID
- `DELETE /api/v1/quality-metrics/{metric_id}` - Delete a metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Module
- Tracks a migration module with phase (phase_0 to phase_4) and status
- Supports traffic percentage for gradual rollout
- Auto-calculates defect count

### Defect
- Associated with a module
- Priority levels: P0 (critical) to P3 (low)
- Status: open, in_progress, resolved, closed
- Auto-generated defect numbers (DEF-001, DEF-002, etc.)

### Quality Metric
- Records various metrics per module
- Types: test_coverage, lighthouse_score, bundle_size, fcp, tti
- Auto-computes whether threshold is passed based on metric type

## Environment Variables

- `APP_BASE_PATH` - Optional base path for reverse proxy setups