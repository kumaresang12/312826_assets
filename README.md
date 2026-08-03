# Migration Tracker API

API for tracking Angular to React migration phases, components, and test coverage.

## Features

- Track migration phases with status and progress
- Manage components being migrated with type categorization
- Log and track defects found during migration
- Dashboard with summary metrics

## Quick Start

### Local Development

1. Create virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Docker

Build and run:
```bash
docker build -t migration-tracker .
docker run -p 8000:8000 migration-tracker
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Phases
- `GET /api/v1/phases` - List all phases
- `POST /api/v1/phases` - Create a phase
- `GET /api/v1/phases/{id}` - Get phase details
- `PUT /api/v1/phases/{id}` - Update a phase
- `DELETE /api/v1/phases/{id}` - Delete a phase

### Components
- `GET /api/v1/components` - List components (with pagination)
- `POST /api/v1/components` - Create a component
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Defects
- `GET /api/v1/defects` - List defects (with pagination)
- `POST /api/v1/defects` - Create a defect
- `GET /api/v1/defects/{id}` - Get defect details
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration summary metrics

## Data Model

### Phase
- Represents a migration phase with timeline and target metrics
- Statuses: not_started, in_progress, completed, blocked

### Component
- Represents a UI component being migrated
- Types: atom, molecule, organism, page
- Statuses: pending, in_progress, migrated, testing, deployed

### Defect
- Represents issues found during migration
- Severity: p0 (critical), p1, p2, p3
- Statuses: open, in_progress, resolved, closed

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |