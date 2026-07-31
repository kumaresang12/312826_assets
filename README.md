# Migration Tracker API

API for tracking Angular to React migration projects, components, and defects.

## Features

- Track multiple applications being migrated from Angular to React
- Manage component migration status and complexity
- Track defects found during migration
- Dashboard with overall migration statistics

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
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Applications
- `GET /api/v1/applications` - List all applications
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application

### Components
- `GET /api/v1/components` - List all components
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Defects
- `GET /api/v1/defects` - List all defects
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect details
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Once the server is running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Application
- Represents an Angular application being migrated to React
- Tracks migration status, progress, and target completion date

### Component
- Represents a single component within an application
- Tracks complexity, phase, and migration status

### Defect
- Represents a bug or issue found during migration
- Can be linked to a specific application and optionally to a component
- Uses severity levels (P0-P3) for prioritization

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)