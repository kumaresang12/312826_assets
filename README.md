# Java-to-Python Migration Tracker API

API for tracking Java-to-Python migration projects, managing migration waves, and monitoring conversion progress.

## Features

- **Project Management**: Create, update, and track migration projects
- **Wave Management**: Organize migrations into sequential waves (foundation, core_layer, business_logic, integrations, hardening)
- **Validation Tracking**: Record and monitor validation results (test_coverage, type_hints, pylint_score, performance)
- **Dashboard Statistics**: Aggregate statistics across all projects and waves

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
docker build -t migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Projects
- `GET /api/v1/projects` - List all projects (with search, filter, sort, pagination)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Waves
- `GET /api/v1/projects/{project_id}/waves` - List waves for a project
- `POST /api/v1/projects/{project_id}/waves` - Create a new wave
- `GET /api/v1/waves/{wave_id}` - Get wave details
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Validations
- `GET /api/v1/waves/{wave_id}/validations` - List validations for a wave
- `POST /api/v1/waves/{wave_id}/validations` - Record a validation result
- `DELETE /api/v1/validations/{validation_id}` - Delete a validation

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Once the application is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Project
- Tracks migration projects with Java version, target Python version, estimated LOC
- Status: planning, in_progress, completed, on_hold
- Automatically calculates completion_percentage based on completed waves

### Wave
- Represents a migration phase within a project
- Types: foundation, core_layer, business_logic, integrations, hardening
- Sequence order must be unique within a project (1-10)
- Tracks planned and actual dates

### Validation
- Records quality validation results for a wave
- Types: test_coverage, type_hints, pylint_score, performance
- Automatically computes passed status based on score vs target_score
- Default target scores: test_coverage=85, type_hints=90, pylint_score=80, performance=80

## Sample Data

The application seeds sample data on startup including:
- 3 sample projects (in_progress, planning, completed)
- Multiple waves with different statuses
- Validation records demonstrating pass/fail scenarios