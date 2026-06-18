# Migration Tracker API

API for tracking React to Angular migration progress, component status, and team assignments.

## Features

- Track React components being migrated to Angular
- Manage developer assignments and workload
- Create and monitor migration tasks by phase
- View dashboard statistics for migration progress

## Setup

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

### Components
- `GET /api/v1/components` - List all components with filtering and pagination
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get a single component
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Developers
- `GET /api/v1/developers` - List all developers
- `POST /api/v1/developers` - Create a new developer
- `GET /api/v1/developers/{id}` - Get a single developer
- `PUT /api/v1/developers/{id}` - Update a developer
- `DELETE /api/v1/developers/{id}` - Delete a developer

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all migration tasks
- `POST /api/v1/migration-tasks` - Create a new migration task
- `GET /api/v1/migration-tasks/{id}` - Get a single migration task
- `PUT /api/v1/migration-tasks/{id}` - Update a migration task
- `DELETE /api/v1/migration-tasks/{id}` - Delete a migration task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

### Health
- `GET /api/v1/health` - Health check endpoint

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses an in-memory data store. Data will be reset when the application restarts. Sample data is automatically seeded on startup.