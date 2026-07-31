# Migration Tracker API

API for tracking Angular to React migration progress, components, and team assignments.

## Features

- Track components being migrated from Angular to React
- Manage team members and their assignments
- Create and track migration tasks
- Dashboard with migration statistics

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

The API will be available at http://localhost:8000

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
- `GET /api/v1/health` - Check service health

### Components
- `GET /api/v1/components` - List all components (with filtering and pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Team Members
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{id}` - Get team member by ID
- `PUT /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Delete a team member

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all migration tasks
- `POST /api/v1/migration-tasks` - Create a new migration task
- `GET /api/v1/migration-tasks/{id}` - Get migration task by ID
- `PUT /api/v1/migration-tasks/{id}` - Update a migration task
- `DELETE /api/v1/migration-tasks/{id}` - Delete a migration task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Data Storage

This application uses an in-memory store for data persistence. Data will be reset when the application restarts. Sample data is automatically seeded on startup.