# My Worklist API

API for managing tasks assigned to users across multiple projects and clients.

## Features

- View worklist tasks in a flat table view with filtering, sorting, and pagination
- Filter tasks by client, project, and task type
- Mark tasks as completed
- Get available filter options for the worklist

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

### Using Docker

1. Build the image:
```bash
docker build -t my-worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 my-worklist-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Returns API health status

### Worklist
- `GET /api/v1/worklist/tasks` - Get user's worklist tasks with filtering, sorting, and pagination
- `GET /api/v1/worklist/filters` - Get available filter options for the worklist

### Tasks
- `POST /api/v1/tasks/{task_id}/complete` - Mark a task as completed

## Query Parameters for Worklist Tasks

| Parameter | Type | Description |
|-----------|------|-------------|
| search | string | Search term to filter by client name, project name, or step name |
| client_id | string[] | Filter by client ID (can be repeated for multiple clients) |
| project_id | string[] | Filter by project ID (can be repeated for multiple projects) |
| task_type | string[] | Filter by task type: Review, Approval, Input Required |
| sort_by | string | Field to sort by: client_name, project_name, step_name, task_name, status |
| order | string | Sort order: asc, desc |
| page | integer | Page number (1-indexed, default: 1) |
| page_size | integer | Results per page (1-100, default: 10) |

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data is seeded on startup with sample clients, projects, steps, tasks, and users. Data will be reset when the application restarts.