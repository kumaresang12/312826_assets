# Migration Tracker API

API for tracking Angular-to-React migration progress across applications, waves, and tasks.

## Features

- Track multiple applications being migrated
- Organize migration work into waves per application
- Create and manage tasks within each wave
- Dashboard with overall progress statistics
- Full CRUD operations for all entities
- Filtering, sorting, and pagination support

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

The API will be available at `http://localhost:8000`.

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
- `GET /api/v1/applications` - List applications (with filtering, sorting, pagination)
- `POST /api/v1/applications` - Create an application
- `GET /api/v1/applications/{id}` - Get application by ID
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application

### Waves
- `GET /api/v1/waves` - List waves (with filtering, sorting, pagination)
- `POST /api/v1/waves` - Create a wave
- `GET /api/v1/waves/{id}` - Get wave by ID
- `PUT /api/v1/waves/{id}` - Update a wave
- `DELETE /api/v1/waves/{id}` - Delete a wave

### Tasks
- `GET /api/v1/tasks` - List tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a task
- `GET /api/v1/tasks/{id}` - Get task by ID
- `PUT /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Application
- Represents an application being migrated from Angular to React
- Has a unique name, status, tech lead, and target completion date
- Computed fields: progress_percent, total_waves, completed_waves

### Wave
- Represents a phase/wave of migration work for an application
- Has a wave_number (1-10) unique within its application
- Tracks start/end dates and rollout percentage
- Computed fields: total_tasks, completed_tasks

### Task
- Represents a specific migration task within a wave
- Has title, description, status, priority, assignee
- Tracks due date and estimated hours
- Computed field: is_overdue

## Sample Data

The application is seeded with sample data on startup:
- 3 applications with different statuses
- 4 waves across the applications
- 8 tasks in various states