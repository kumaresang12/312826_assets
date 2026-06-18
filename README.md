# HDFC Migration Tracker API

API for tracking Angular to React migration projects, modules, and quality metrics.

## Features

- **Project Management**: Track migration projects with status, priority, and progress
- **Module Tracking**: Manage individual modules within projects
- **Quality Metrics**: Record and monitor test coverage, bundle size, performance metrics
- **Team Management**: Manage team members and their assignments
- **Dashboard**: View aggregated statistics and project health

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
docker build -t hdfc-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 hdfc-migration-tracker
```

## API Endpoints

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Modules
- `GET /api/v1/modules` - List all modules
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module details
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Quality Metrics
- `GET /api/v1/quality-metrics` - List quality metrics
- `POST /api/v1/quality-metrics` - Record a new metric
- `GET /api/v1/quality-metrics/{metric_id}` - Get metric details
- `DELETE /api/v1/quality-metrics/{metric_id}` - Delete a metric

### Team Members
- `GET /api/v1/team-members` - List team members
- `POST /api/v1/team-members` - Add a team member
- `GET /api/v1/team-members/{member_id}` - Get member details
- `PUT /api/v1/team-members/{member_id}` - Update a member
- `DELETE /api/v1/team-members/{member_id}` - Remove a member

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard statistics

### Health
- `GET /api/v1/health` - Health check endpoint

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses an in-memory data store. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |