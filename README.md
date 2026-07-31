# Migration Tracker API

API for tracking Angular-to-React migration progress, modules, and team assignments.

## Features

- **Modules**: Track migration modules with status, progress, priority, and phase
- **Tasks**: Manage migration tasks with assignees, story points, and due dates
- **Team Members**: Manage team members with roles and capacity tracking
- **Dashboard**: View overall migration progress and statistics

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
docker build -t migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Modules
- `GET /api/v1/modules` - List modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a module
- `GET /api/v1/modules/stats` - Get module statistics
- `GET /api/v1/modules/{id}` - Get a module
- `PUT /api/v1/modules/{id}` - Update a module
- `DELETE /api/v1/modules/{id}` - Delete a module

### Tasks
- `GET /api/v1/tasks` - List tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a task
- `GET /api/v1/tasks/{id}` - Get a task
- `PUT /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Delete a task

### Team Members
- `GET /api/v1/team-members` - List team members
- `POST /api/v1/team-members` - Create a team member
- `GET /api/v1/team-members/{id}` - Get a team member
- `PUT /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Delete a team member

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary metrics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.