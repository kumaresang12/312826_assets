# My Worklist - Task Management Dashboard API

API for managing tasks, projects, clients, and user worklists across multiple engagements.

## Features

- **User Management**: Get current user profile
- **Worklist**: View and manage tasks assigned to the current user
- **Task Completion**: Mark tasks as completed
- **Filtering & Sorting**: Filter worklist by client, project, and task type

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
docker build -t my-worklist .
```

2. Run the container:
```bash
docker run -p 8000:8000 my-worklist
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Returns API health status

### Users
- `GET /api/v1/users/me` - Get current user profile

### Worklist
- `GET /api/v1/worklist` - Get flat worklist with filtering, sorting, and pagination
- `GET /api/v1/worklist/filters` - Get available filter options

### Tasks
- `PATCH /api/v1/tasks/{task_id}/complete` - Mark a task as completed

## Query Parameters for Worklist

| Parameter | Type | Description |
|-----------|------|-------------|
| search | string | Search across clients, projects, and steps |
| client_id | array[uuid] | Filter by client IDs (multiple allowed) |
| project_id | array[uuid] | Filter by project IDs (multiple allowed) |
| task_type | array[string] | Filter by task type: Review, Approval, Input Required |
| sort_by | string | Sort field: client_name, project_name, step_name, task_name, status |
| order | string | Sort order: asc, desc |
| page | integer | Page number (default: 1) |
| page_size | integer | Results per page (default: 10, max: 100) |

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

The application uses an in-memory store with the following entities:

- **Users**: User profiles with roles
- **Clients**: Client organizations
- **Projects**: Projects belonging to clients
- **Steps**: Project steps/phases
- **Tasks**: Tasks within steps, assigned to users
- **Activity Logs**: Track task completions and other activities

## Sample Data

The application is seeded with sample data on startup:
- 3 users (including the current user "John Smith")
- 3 clients across different industries
- 3 active projects
- Multiple steps per project
- Various tasks in different statuses