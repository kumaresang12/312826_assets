# Migration Tracker API

API for tracking Angular-to-React migration progress, tasks, and quality metrics.

## Features

- **Migration Tasks**: Track and manage migration tasks with phases, priorities, and status tracking
- **Team Members**: Manage team members with roles and allocation tracking
- **Quality Metrics**: Record and monitor quality metrics like test coverage, performance scores, etc.
- **Dashboard**: Get summary statistics for migration progress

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
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all migration tasks (with filtering, sorting, pagination)
- `POST /api/v1/migration-tasks` - Create a new migration task
- `GET /api/v1/migration-tasks/{task_id}` - Get a specific migration task
- `PUT /api/v1/migration-tasks/{task_id}` - Update a migration task
- `DELETE /api/v1/migration-tasks/{task_id}` - Delete a migration task

### Team Members
- `GET /api/v1/team-members` - List all team members (with filtering, sorting, pagination)
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{member_id}` - Get a specific team member
- `PUT /api/v1/team-members/{member_id}` - Update a team member
- `DELETE /api/v1/team-members/{member_id}` - Delete a team member

### Quality Metrics
- `GET /api/v1/quality-metrics` - List all quality metrics (with filtering, sorting, pagination)
- `POST /api/v1/quality-metrics` - Record a new quality metric
- `GET /api/v1/quality-metrics/{metric_id}` - Get a specific quality metric
- `DELETE /api/v1/quality-metrics/{metric_id}` - Delete a quality metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## API Documentation

Once the server is running, you can access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)