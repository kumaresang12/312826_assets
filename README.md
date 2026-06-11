# Worklist Management API

API for managing user worklist tasks across projects and journeys.

## Features

- **Tasks**: View and update task status across projects and journeys
- **Clients**: Full CRUD operations for client management
- **Projects**: Full CRUD operations for project management
- **Dashboard**: Aggregated statistics for quick overview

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
docker build -t worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Tasks
- `GET /api/v1/tasks` - List all tasks (with search, filter, sort, pagination)
- `GET /api/v1/tasks/{task_id}` - Get a single task
- `PUT /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get a single client
- `PUT /api/v1/clients/{client_id}` - Update a client
- `DELETE /api/v1/clients/{client_id}` - Delete a client

### Projects
- `GET /api/v1/projects` - List all projects (with search, filter, sort, pagination)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get a single project
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Tasks List
- `search` - Keyword search across project name, client name, step name, task type
- `client_id` - Filter by client ID
- `project_id` - Filter by project ID
- `task_type` - Filter by task type (Review, Approve, Input Required)
- `status` - Filter by status (Mark as completed, Completed)
- `sort_by` - Sort field (project_name, client_name, step_name, task_type, assigned_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 10, max: 100)

### Projects List
- `search` - Search by project name
- `client_id` - Filter by client ID
- `status` - Filter by status (Active, On Hold, Completed, Cancelled)
- `sort_by` - Sort field (name, client_name, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 10, max: 100)

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`