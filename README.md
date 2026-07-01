# Beta Application - Task and Project Management System

A REST API for managing tasks and projects with dashboard statistics.

## Features

- **Projects**: Create, read, update, delete projects with status tracking
- **Tasks**: Manage tasks within projects with priority and status
- **Dashboard**: View aggregated statistics and recent tasks
- **Filtering & Pagination**: Search, filter, sort, and paginate results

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
docker build -t beta-app .
```

2. Run the container:
```bash
docker run -p 8000:8000 beta-app
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Projects
- `GET /api/v1/projects` - List projects (with filtering, sorting, pagination)
- `POST /api/v1/projects` - Create a project
- `GET /api/v1/projects/{project_id}` - Get a project
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Tasks
- `GET /api/v1/tasks` - List tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a task
- `GET /api/v1/tasks/{task_id}` - Get a task
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-tasks` - Get recent tasks

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Project Structure

```
├── src/
│   ├── __init__.py
│   ├── database.py      # In-memory store
│   ├── models.py        # Entity keys
│   ├── schemas.py       # Pydantic models
│   ├── main.py          # FastAPI application
│   ├── routes/
│   │   ├── __init__.py
│   │   └── api.py       # API routes
│   └── services/
│       ├── __init__.py
│       └── core.py      # Business logic
├── app.py               # Entry point
├── requirements.txt
├── Dockerfile
└── README.md
```

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes