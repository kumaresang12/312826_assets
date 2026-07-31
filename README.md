# Migration Tracker API

API for tracking Angular-to-React migration progress, modules, and team assignments.

## Features

- **Teams**: Manage migration teams with member counts and leads
- **Modules**: Track migration modules with progress, status, and due dates
- **Defects**: Log and track defects found during migration
- **Dashboard**: Get summary statistics on migration progress

## Quick Start

### Local Development

1. Create a virtual environment:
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

The API will be available at `http://localhost:8000`

### Using Docker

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

### Teams
- `GET /api/v1/teams` - List all teams (with pagination and search)
- `POST /api/v1/teams` - Create a new team
- `GET /api/v1/teams/{team_id}` - Get team by ID
- `PUT /api/v1/teams/{team_id}` - Update team
- `DELETE /api/v1/teams/{team_id}` - Delete team

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module by ID
- `PUT /api/v1/modules/{module_id}` - Update module
- `DELETE /api/v1/modules/{module_id}` - Delete module

### Defects
- `GET /api/v1/defects` - List all defects (with filtering, sorting, pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{defect_id}` - Get defect by ID
- `PUT /api/v1/defects/{defect_id}` - Update defect
- `DELETE /api/v1/defects/{defect_id}` - Delete defect

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Module Status Values
- `not_started` - Module not yet started
- `in_progress` - Module actively being worked on
- `testing` - Module in testing phase
- `completed` - Module migration completed
- `blocked` - Module blocked by dependencies

## Defect Severity Levels
- `p0` - Critical (production down)
- `p1` - High (major feature broken)
- `p2` - Medium (minor feature broken)
- `p3` - Low (cosmetic issues)

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`