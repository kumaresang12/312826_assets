# Migration Tracker API

API for tracking Angular-to-React migration phases, components, and defects.

## Features

- **Phases**: Track migration phases with status, progress, and dates
- **Components**: Manage components being migrated with type and status
- **Defects**: Track defects found during migration with priority and status
- **Dashboard**: Get summary statistics for the migration progress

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

### Phases
- `GET /api/v1/phases` - List all phases
- `POST /api/v1/phases` - Create a new phase
- `GET /api/v1/phases/{phase_id}` - Get a specific phase
- `PUT /api/v1/phases/{phase_id}` - Update a phase
- `DELETE /api/v1/phases/{phase_id}` - Delete a phase

### Components
- `GET /api/v1/components` - List all components (paginated)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get a specific component
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Defects
- `GET /api/v1/defects` - List all defects (paginated)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{defect_id}` - Get a specific defect
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Query Parameters

### Phases
- `status`: Filter by status (not_started, in_progress, completed, blocked)
- `sort_by`: Sort field (phase_number, name, start_date, progress_percent)
- `order`: Sort order (asc, desc)

### Components
- `search`: Search by name
- `phase_id`: Filter by phase
- `status`: Filter by status (pending, in_progress, migrated, testing, verified)
- `component_type`: Filter by type (shared, presentational, container, feature)
- `sort_by`: Sort field (name, component_type, status, created_at)
- `order`: Sort order (asc, desc)
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20, max: 100)

### Defects
- `search`: Search by title
- `component_id`: Filter by component
- `priority`: Filter by priority (p0, p1, p2, p3)
- `status`: Filter by status (open, in_progress, resolved, closed)
- `sort_by`: Sort field (defect_number, title, priority, status, created_at)
- `order`: Sort order (asc, desc)
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20, max: 100)

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`