# Migration Tracker API

API for tracking Angular-to-React migration progress, component status, and quality metrics.

## Features

- **Component Tracking**: Track migration status, bundle sizes, and rollout percentages
- **Quality Gates**: Record and monitor quality gate results (test coverage, accessibility, performance, etc.)
- **Defect Management**: Log and track defects found during migration
- **Statistics**: Get aggregated statistics for components and defects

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
- `GET /api/v1/health` - Health check endpoint

### Components
- `GET /api/v1/components` - List all components (with filtering and pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/stats` - Get component statistics
- `GET /api/v1/components/{component_id}` - Get a specific component
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Quality Gates
- `GET /api/v1/quality-gates` - List all quality gates (with filtering)
- `POST /api/v1/quality-gates` - Create a new quality gate
- `GET /api/v1/quality-gates/{gate_id}` - Get a specific quality gate
- `DELETE /api/v1/quality-gates/{gate_id}` - Delete a quality gate

### Defects
- `GET /api/v1/defects` - List all defects (with filtering and pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/stats` - Get defect statistics
- `GET /api/v1/defects/{defect_id}` - Get a specific defect
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

## Query Parameters

### Component List
- `search` - Search by component name
- `status` - Filter by status (pending, in_progress, testing, deployed, completed)
- `priority` - Filter by priority (P0, P1, P2, P3)
- `sort_by` - Sort field (name, priority, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Quality Gate List
- `component_id` - Filter by component
- `gate_type` - Filter by gate type
- `passed` - Filter by pass/fail status
- `sort_by` - Sort field (gate_type, created_at, score)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Defect List
- `search` - Search by title or description
- `component_id` - Filter by component
- `severity` - Filter by severity (critical, major, minor, trivial)
- `status` - Filter by status (open, in_progress, resolved, closed)
- `sort_by` - Sort field (title, severity, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.