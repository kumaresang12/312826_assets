# Migration Dashboard API

API for managing Angular to React migration components, tracking migration waves, and monitoring quality metrics.

## Features

- **Component Management**: Track Angular components being migrated to React
- **Quality Metrics**: Monitor quality metrics like test coverage, error rates, and performance scores
- **Feature Flags**: Manage gradual rollout of React components
- **Dashboard Summary**: View aggregated migration statistics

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
docker build -t migration-dashboard-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-dashboard-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Components
- `GET /api/v1/components` - List all components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get a component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Quality Metrics
- `GET /api/v1/quality-metrics` - List all quality metrics
- `POST /api/v1/quality-metrics` - Record a new quality metric
- `GET /api/v1/quality-metrics/{id}` - Get a quality metric by ID
- `DELETE /api/v1/quality-metrics/{id}` - Delete a quality metric

### Feature Flags
- `GET /api/v1/feature-flags` - List all feature flags
- `POST /api/v1/feature-flags` - Create a new feature flag
- `GET /api/v1/feature-flags/{id}` - Get a feature flag by ID
- `PUT /api/v1/feature-flags/{id}` - Update a feature flag
- `DELETE /api/v1/feature-flags/{id}` - Delete a feature flag

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for all routes | `` (empty) |

## Data Model

### Component
- `id`: UUID (auto-generated)
- `name`: Component name (unique, max 100 chars)
- `description`: Optional description (max 500 chars)
- `angular_path`: Path to Angular component (required)
- `react_path`: Path to React component (optional)
- `wave`: Migration wave (1-4)
- `complexity`: low, medium, high
- `status`: pending, in_progress, migrated, verified, rolled_back
- `dependencies`: Array of dependency names
- `notes`: Additional notes
- `test_coverage`: Test coverage percentage (0-100)

### Quality Metric
- `id`: UUID (auto-generated)
- `component_id`: Reference to component
- `metric_type`: error_rate, response_time, test_coverage, lighthouse_score, bundle_size
- `value`: Numeric value
- `target_value`: Target threshold
- `unit`: Unit of measurement
- `is_passing`: Computed based on thresholds

### Feature Flag
- `id`: UUID (auto-generated)
- `name`: Flag name (unique, max 100 chars)
- `component_id`: Reference to component
- `is_enabled`: Boolean
- `rollout_percentage`: 0-100
- `targeting_rules`: Optional targeting rules

## Quality Gate Thresholds

| Metric Type | Passing Condition |
|-------------|-------------------|
| error_rate | ≤ 0.5% |
| response_time | ≤ 2000ms |
| test_coverage | ≥ 80% |
| lighthouse_score | ≥ 90 |
| bundle_size | ≤ 680KB |