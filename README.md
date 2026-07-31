# Migration Tracker API

API for tracking Angular-to-React migration projects, modules, and sprints.

## Features

- **Modules**: Track migration modules with status, phase, priority, and performance metrics
- **Sprints**: Manage sprints with goals, dates, and velocity tracking
- **Incidents**: Log and track production incidents related to modules
- **Dashboard**: View aggregated statistics across all entities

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

3. Access the API at `http://localhost:8000`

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

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{id}` - Get module by ID
- `PUT /api/v1/modules/{id}` - Update a module
- `DELETE /api/v1/modules/{id}` - Delete a module

### Sprints
- `GET /api/v1/sprints` - List all sprints (with filtering, sorting, pagination)
- `POST /api/v1/sprints` - Create a new sprint
- `GET /api/v1/sprints/{id}` - Get sprint by ID
- `PUT /api/v1/sprints/{id}` - Update a sprint
- `DELETE /api/v1/sprints/{id}` - Delete a sprint

### Incidents
- `GET /api/v1/incidents` - List all incidents (with filtering, sorting, pagination)
- `POST /api/v1/incidents` - Create a new incident
- `GET /api/v1/incidents/{id}` - Get incident by ID
- `PUT /api/v1/incidents/{id}` - Update an incident
- `DELETE /api/v1/incidents/{id}` - Delete an incident

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated dashboard statistics

## Query Parameters

### List Endpoints

| Parameter | Description |
|-----------|-------------|
| `search` | Search by name/title |
| `status` | Filter by status |
| `phase` | Filter by phase (modules only) |
| `severity` | Filter by severity (incidents only) |
| `module_id` | Filter by module (incidents only) |
| `sort_by` | Sort field |
| `order` | Sort order (asc/desc) |
| `page` | Page number (default: 1) |
| `page_size` | Items per page (default: 20, max: 100) |

## Data Models

### Module
- Tracks migration progress for individual components
- Fields: name, description, phase, status, priority, traffic_percentage, progress, performance metrics

### Sprint
- Manages development sprints
- Fields: name, goal, start_date, end_date, status, velocity_target, velocity_actual

### Incident
- Logs production issues related to modules
- Fields: title, description, severity, status, module_id, root_cause, resolution

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |