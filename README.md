# Migration Tracker API

API for tracking C++ to Python migration progress, managing migration waves, components, and quality metrics.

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
- `GET /api/v1/waves/{wave_id}` - Get a specific wave
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Components
- `GET /api/v1/components` - List all components
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get a specific component
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Quality Reports
- `GET /api/v1/quality-reports` - List all quality reports
- `POST /api/v1/quality-reports` - Create a new quality report
- `GET /api/v1/quality-reports/{report_id}` - Get a specific report
- `PUT /api/v1/quality-reports/{report_id}` - Update a report
- `DELETE /api/v1/quality-reports/{report_id}` - Delete a report

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Wave
Migration waves represent phases of the migration project:
- **Phases**: foundation, core_services, business_logic, optimization
- **Statuses**: planned, in_progress, completed, blocked

### Component
Components are the individual C++ modules being migrated:
- **Statuses**: pending, in_progress, testing, validated, deployed, decommissioned
- **Priorities**: critical, high, medium, low
- **Coverage Target**: 85%
- **Performance Variance Target**: ±10%

### Quality Report
Quality reports track the testing and validation metrics:
- **Types**: weekly, milestone, final
- **Quality Gate**: Passes when coverage ≥ 85%, zero security vulnerabilities, and performance score ≥ 95%

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (default: empty)