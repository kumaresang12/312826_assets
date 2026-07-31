# Migration Tracker API

API for tracking Angular to React migration progress, waves, components, and quality metrics.

## Features

- **Waves**: Manage migration waves with progress tracking
- **Components**: Track individual component migration status
- **Quality Metrics**: Record and monitor quality metrics per wave
- **Dashboard**: Get aggregated summary statistics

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

### Health
- `GET /api/v1/health` - Health check

### Waves
- `GET /api/v1/waves` - List all waves
- `POST /api/v1/waves` - Create a wave
- `GET /api/v1/waves/{wave_id}` - Get wave details
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Components
- `GET /api/v1/components` - List components (with pagination, filtering, search)
- `POST /api/v1/components` - Create a component
- `GET /api/v1/components/{component_id}` - Get component details
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Quality Metrics
- `GET /api/v1/quality-metrics` - List quality metrics
- `POST /api/v1/quality-metrics` - Record a quality metric
- `GET /api/v1/quality-metrics/{metric_id}` - Get metric details
- `DELETE /api/v1/quality-metrics/{metric_id}` - Delete a metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary

## API Documentation

When running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Wave
- `id`: UUID
- `name`: Wave name (max 100 chars)
- `wave_number`: Unique number 1-10
- `description`: Optional description
- `status`: not_started | in_progress | completed | blocked
- `target_component_count`: Target number of components
- `estimated_hours_min/max`: Estimated effort range
- `start_date`, `target_end_date`, `actual_end_date`: Dates

### Component
- `id`: UUID
- `name`: Component name (max 150 chars)
- `wave_id`: Reference to Wave
- `angular_path`: Source Angular file path
- `react_path`: Target React file path (optional)
- `complexity`: low | medium | high
- `status`: pending | in_progress | migrated | testing | verified
- `assignee`: Optional assignee name
- `notes`: Optional notes

### Quality Metric
- `id`: UUID
- `wave_id`: Reference to Wave
- `metric_type`: unit_coverage | integration_coverage | e2e_coverage | performance | accessibility
- `value`: Current value (0-100)
- `target_value`: Target value (0-100)
- `notes`: Optional notes
- `recorded_at`: Timestamp when recorded

## Environment Variables

- `APP_BASE_PATH`: Base path for the application (default: empty)