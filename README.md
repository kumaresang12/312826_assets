# Worklist Application API

A centralized worklist application API for viewing and managing tasks across all projects and clients.

## Features

- **Worklist Management**: View and filter tasks organized hierarchically by client, project, and step
- **Task Management**: View task details and update task status
- **Client & Project Management**: List and view clients and projects
- **Dashboard**: Get aggregated statistics and recent activity
- **Marketplace**: Browse available solutions and templates
- **Favorites**: Save and manage favorite items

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

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Worklist
- `GET /api/v1/worklist` - Get user's worklist with filtering and pagination
- `GET /api/v1/worklist/filters` - Get available filter options
- `GET /api/v1/worklist/export` - Export worklist data (CSV or JSON)

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List all clients
- `GET /api/v1/clients/{client_id}` - Get client details

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details

### User
- `GET /api/v1/user/profile` - Get current user profile

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/solutions` - List marketplace solutions
- `GET /api/v1/marketplace/solutions/{solution_id}` - Get solution details

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove item from favorites

## Task Statuses

- `review` - Task is under review
- `completed` - Task has been completed
- `input_required` - Task requires additional input
- `approval` - Task is awaiting approval

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)