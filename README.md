# Migration Tracker API

API for tracking Angular to React migration waves, components, and defects.

## Features

- **Waves**: Track migration phases with progress monitoring
- **Components**: Manage individual components being migrated
- **Defects**: Track and resolve issues found during migration
- **Dashboard**: View aggregated statistics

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
docker build -t migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Waves
- `GET /api/v1/waves` - List all waves (with filtering, sorting, pagination)
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{wave_id}` - Get wave by ID
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Components
- `GET /api/v1/components` - List all components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get component by ID
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Defects
- `GET /api/v1/defects` - List all defects (with filtering, sorting, pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{defect_id}` - Get defect by ID
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated statistics

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Wave
- Tracks migration phases
- Status: planned, in_progress, completed, blocked
- Progress: 0-100%

### Component
- Individual components being migrated
- Types: presentational, container, service, directive, pipe
- Status: pending, in_progress, migrated, verified
- Test coverage tracking

### Defect
- Issues found during migration
- Severity: critical, high, medium, low
- Status: open, in_progress, resolved, closed
- Auto-generated defect numbers (DEF-001, DEF-002, etc.)

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional, for reverse proxy setups)