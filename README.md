# Acme Corp Dashboard API

API for the Angular SPA dashboard application with user management, projects, and tasks.

## Features

- **User Management**: Create, read, update, and delete users with roles and statuses
- **Project Management**: Manage projects with owners, status tracking, and date ranges
- **Task Management**: Track tasks with assignments, priorities, and due dates
- **Dashboard Statistics**: Aggregated statistics for the dashboard view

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
docker build -t acme-dashboard-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 acme-dashboard-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Users
- `GET /api/v1/users` - List all users (with filtering, sorting, pagination)
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{user_id}` - Get user by ID
- `PUT /api/v1/users/{user_id}` - Update a user
- `DELETE /api/v1/users/{user_id}` - Delete a user

### Projects
- `GET /api/v1/projects` - List all projects (with filtering, sorting, pagination)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Query Parameters

### Filtering
- `search` - Search by relevant text fields
- `status` - Filter by status
- `role` - Filter by role (users only)
- `priority` - Filter by priority (tasks only)
- `owner_id` - Filter by project owner (projects only)
- `project_id` - Filter by project (tasks only)
- `assignee_id` - Filter by assignee (tasks only)

### Sorting
- `sort_by` - Field to sort by (default: `created_at`)
- `order` - Sort order: `asc` or `desc` (default: `desc`)

### Pagination
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Storage

This application uses an in-memory data store. All data is reset when the application restarts. Sample data is automatically seeded on startup.