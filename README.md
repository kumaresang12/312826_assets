# Worklist API

API for managing user worklist tasks across projects and journeys.

## Features

- Task management with filtering, sorting, and pagination
- Client and project management
- Support for journeys and steps within projects
- Task status toggling (Mark as completed / Completed)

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
docker build -t worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Returns service health status

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering, sorting, and pagination
  - Query params: `search`, `client_id`, `project_id`, `task_type`, `status`, `sort_by`, `order`, `page`, `page_size`
- `GET /api/v1/tasks/{task_id}` - Get a specific task
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List all clients
  - Query params: `search`

### Projects
- `GET /api/v1/projects` - List all projects
  - Query params: `search`, `client_id`

## Data Model

### Task Types
- Review
- Approve
- Provide Input

### Task Statuses
- Mark as completed
- Completed

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path for the API (for reverse proxy setups) | (empty) |

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`