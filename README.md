# Migration Tracker API

API for tracking Angular-to-React migration progress, components, and quality metrics.

## Features

- Track migration components with status, phase, and priority
- Log and manage defects associated with components
- Record quality gate checks with metrics
- Dashboard statistics for migration progress overview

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

The API will be available at `http://localhost:8000`.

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
- `GET /api/v1/health` - Service health status

### Components
- `GET /api/v1/components` - List all components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Defects
- `GET /api/v1/defects` - List all defects (with filtering, sorting, pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect by ID
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Quality Gates
- `GET /api/v1/quality-gates` - List all quality gate checks
- `POST /api/v1/quality-gates` - Record a quality gate check
- `GET /api/v1/quality-gates/{id}` - Get quality gate by ID
- `DELETE /api/v1/quality-gates/{id}` - Delete a quality gate check

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Query Parameters

### Components List
- `search` - Search by component name
- `status` - Filter by status (not_started, in_progress, code_review, qa_testing, completed)
- `phase` - Filter by phase (foundation, core_migration, feature_migration, optimization, decommission)
- `priority` - Filter by priority (critical, high, medium, low)
- `sort_by` - Sort field (name, status, priority, created_at, estimated_hours)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Defects List
- `search` - Search by title or description
- `severity` - Filter by severity (p0_critical, p1_high, p2_medium, p3_low)
- `status` - Filter by status (open, in_progress, resolved, closed)
- `component_id` - Filter by component
- `sort_by`, `order`, `page`, `page_size` - Pagination controls

### Quality Gates List
- `component_id` - Filter by component
- `gate_type` - Filter by gate type (pre_migration, code_complete, pre_merge, production_readiness)
- `passed` - Filter by pass/fail status (true/false)
- `sort_by`, `order`, `page`, `page_size` - Pagination controls

## Data Storage

This API uses in-memory storage. Data persists only for the lifetime of the process. Sample data is automatically seeded on startup.