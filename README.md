# Migration Tracker API

API for tracking React to Angular component migration progress, performance metrics, and deployment status.

## Features

- **Bundle Management**: Organize components into migration bundles with priorities and deadlines
- **Component Tracking**: Track individual component migration status and issues
- **Performance Metrics**: Record and analyze performance metrics for migrated components
- **Dashboard Summary**: Get aggregated statistics on migration progress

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
- `GET /api/v1/health` - Service health check

### Bundles
- `GET /api/v1/bundles` - List all bundles (with filtering and pagination)
- `POST /api/v1/bundles` - Create a new bundle
- `GET /api/v1/bundles/{bundle_id}` - Get bundle by ID
- `PUT /api/v1/bundles/{bundle_id}` - Update a bundle
- `DELETE /api/v1/bundles/{bundle_id}` - Delete a bundle

### Components
- `GET /api/v1/components` - List all components (with filtering and pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get component by ID
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Metrics
- `GET /api/v1/metrics` - List all metrics (with filtering and pagination)
- `POST /api/v1/metrics` - Record a new metric
- `GET /api/v1/metrics/{metric_id}` - Get metric by ID
- `DELETE /api/v1/metrics/{metric_id}` - Delete a metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration progress summary

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Models

### Bundle
- Represents a group of related components to be migrated together
- Has priority (1-10) and status (planned, active, completed)

### Component
- Represents a React component being migrated to Angular
- Tracks original/target paths, complexity, status, and issues
- Can be assigned to a bundle

### Metric
- Records performance measurements for components
- Types: render_count, state_latency, memory_usage, bundle_size, load_time

## Environment Variables

- `APP_BASE_PATH` - Optional base path for all routes (e.g., `/app`)