# Migration Tracker API

API for tracking Angular to React migration progress, phases, components, and team metrics.

## Features

- **Phase Management**: Track migration phases with status, dates, and progress
- **Component Tracking**: Monitor individual component migration status and complexity
- **Issue Management**: Track bugs and blockers with severity levels
- **Dashboard Metrics**: Real-time aggregated statistics on migration progress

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
docker build -t migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Phases
- `GET /api/v1/phases` - List all phases (filter by status, sort by phase_number/start_date/progress_percent)
- `POST /api/v1/phases` - Create a new phase
- `GET /api/v1/phases/{phase_id}` - Get phase details
- `PUT /api/v1/phases/{phase_id}` - Update a phase
- `DELETE /api/v1/phases/{phase_id}` - Delete a phase

### Components
- `GET /api/v1/components` - List components (filter by phase_id, status, complexity; paginated)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get component details
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Issues
- `GET /api/v1/issues` - List issues (filter by component_id, phase_id, severity, status; paginated)
- `POST /api/v1/issues` - Create a new issue
- `GET /api/v1/issues/{issue_id}` - Get issue details
- `PUT /api/v1/issues/{issue_id}` - Update an issue
- `DELETE /api/v1/issues/{issue_id}` - Delete an issue

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary metrics

## Data Model

### Phase
- Tracks migration phases with planned/actual dates
- Status: `not_started`, `in_progress`, `completed`, `blocked`
- Progress percentage (0-100)

### Component
- Tracks Angular components being migrated to React
- Complexity: `low`, `medium`, `high`, `critical`
- Status: `pending`, `in_progress`, `migrated`, `testing`, `verified`
- Includes estimated/actual hours and test coverage

### Issue
- Tracks migration-related bugs and blockers
- Severity: `p0` (critical), `p1` (high), `p2` (medium), `p3` (low)
- Status: `open`, `in_progress`, `resolved`, `closed`, `wont_fix`
- Auto-generated issue numbers (ISS-001, ISS-002, etc.)

## Interactive Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`