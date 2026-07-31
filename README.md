# Migration Tracker API

API for tracking Angular to React migration progress, applications, and quality metrics.

## Features

- Track applications being migrated from Angular to React
- Manage migration waves and categorize applications
- Track defects found during migration
- Monitor quality gates and milestones
- Dashboard with summary statistics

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

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Docker

Build and run with Docker:

```bash
docker build -t migration-tracker-api .
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Applications
- `GET /api/v1/applications` - List all applications (with filtering, sorting, pagination)
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application

### Defects
- `GET /api/v1/defects` - List all defects (with filtering, sorting, pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect details
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Quality Gates
- `GET /api/v1/quality-gates` - List all quality gates (with filtering, sorting, pagination)
- `POST /api/v1/quality-gates` - Create a new quality gate
- `GET /api/v1/quality-gates/{id}` - Get quality gate details
- `PUT /api/v1/quality-gates/{id}` - Update a quality gate
- `DELETE /api/v1/quality-gates/{id}` - Delete a quality gate

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary statistics

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Application
- Tracks applications being migrated
- Fields: name, description, wave, category, status, progress_percentage, test coverages, bundle_size, tech_lead

### Defect
- Tracks issues found during migration
- Linked to applications
- Fields: title, description, priority, status, assigned_to, resolution_notes

### Quality Gate
- Tracks migration milestones
- Fields: gate_number, name, description, target_month, status, criteria, notes

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/app`)