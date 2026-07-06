# My Worklist API

API for managing task worklist, projects, clients, and user assignments.

## Features

- Hierarchical and flat worklist views
- Task management with status tracking
- Client and project organization
- Marketplace with templates and tools
- Favorites management
- Dashboard with statistics and activity feed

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
docker build -t my-worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 my-worklist-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Worklist
- `GET /api/v1/worklist` - Get hierarchical worklist
- `GET /api/v1/worklist/flat` - Get flat worklist

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task
- `POST /api/v1/tasks/{task_id}/complete` - Complete task

### Clients
- `GET /api/v1/clients` - List clients
- `GET /api/v1/clients/{client_id}` - Get client details

### Projects
- `GET /api/v1/projects` - List projects
- `GET /api/v1/projects/{project_id}` - Get project details

### Filters
- `GET /api/v1/filters` - Get filter options

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### User
- `GET /api/v1/user/profile` - Get user profile

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes