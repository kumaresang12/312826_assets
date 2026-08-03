# Migration Tracker API

API for tracking Angular-to-React migration progress, modules, and quality metrics.

## Features

- **Module Management**: Track migration modules with status, progress, and wave assignments
- **Quality Metrics**: Record and monitor quality metrics including Lighthouse scores, test coverage, bundle size, and accessibility
- **Issue Tracking**: Track migration-related issues with priority and status management
- **Dashboard**: Get aggregated statistics and progress summaries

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
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{id}` - Get a specific module
- `PUT /api/v1/modules/{id}` - Update a module
- `DELETE /api/v1/modules/{id}` - Delete a module

### Quality Metrics
- `GET /api/v1/quality-metrics` - List quality metrics (with filtering)
- `POST /api/v1/quality-metrics` - Record a new quality metric
- `GET /api/v1/quality-metrics/{id}` - Get a specific metric
- `DELETE /api/v1/quality-metrics/{id}` - Delete a metric

### Issues
- `GET /api/v1/issues` - List issues (with filtering, sorting, pagination)
- `POST /api/v1/issues` - Create a new issue
- `GET /api/v1/issues/{id}` - Get a specific issue
- `PUT /api/v1/issues/{id}` - Update an issue
- `DELETE /api/v1/issues/{id}` - Delete an issue

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration summary statistics

## Quality Gate Thresholds

Metrics must meet all of the following to pass the quality gate:
- Lighthouse Score: ≥ 90
- Test Coverage: ≥ 80%
- Bundle Size: ≤ 400KB
- Time to Interactive: ≤ 2500ms
- Accessibility Violations: 0
- Security Vulnerabilities: 0

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`