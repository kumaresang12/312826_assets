# Migration Tracker API

API for tracking Angular-to-React migration progress, module status, and defect management.

## Features

- **Module Management**: Track migration modules with status, progress, and target dates
- **Defect Tracking**: Log and manage defects discovered during migration
- **Quality Metrics**: Record test coverage, Lighthouse scores, and build metrics
- **Dashboard**: Get aggregated statistics on migration progress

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

Or with uvicorn directly:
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

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module details
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Defects
- `GET /api/v1/defects` - List all defects (with filtering, sorting, pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{defect_id}` - Get defect details
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Metrics
- `GET /api/v1/metrics` - List all metrics (with filtering, sorting, pagination)
- `POST /api/v1/metrics` - Record a new metrics snapshot
- `GET /api/v1/metrics/{metric_id}` - Get metric details
- `DELETE /api/v1/metrics/{metric_id}` - Delete a metric record

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated dashboard statistics

## Query Parameters

### Modules
- `search` - Search by module name
- `status` - Filter by status (pending, in_progress, testing, completed, rolled_back)
- `phase` - Filter by phase (phase_2, phase_3)
- `sort_by` - Sort field (name, status, progress_percent, target_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Defects
- `search` - Search by title or description
- `module_id` - Filter by module
- `priority` - Filter by priority (p0, p1, p2, p3)
- `status` - Filter by status (open, in_progress, resolved, closed)
- `sort_by` - Sort field (title, priority, status, created_at, resolved_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Metrics
- `module_id` - Filter by module
- `sort_by` - Sort field (recorded_at, unit_test_coverage, lighthouse_score)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Storage

This application uses an in-memory data store. Data is pre-seeded with sample modules, defects, and metrics on startup. **Data will be reset when the server restarts.**

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`