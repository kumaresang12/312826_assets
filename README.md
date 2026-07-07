# Worklist Application API

API for managing and tracking tasks assigned to users across all clients and projects.

## Features

- Worklist management with hierarchical and flat views
- Task tracking with status updates
- Client and project organization
- Dashboard statistics and recent activity
- Marketplace for solution accelerators and templates
- User favorites management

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
docker build -t worklist-app .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-app
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Worklist
- `GET /api/v1/worklist` - Get user's worklist (hierarchical or flat view)
- `GET /api/v1/worklist/summary` - Get worklist summary statistics

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status
- `POST /api/v1/tasks/{task_id}/complete` - Mark task as completed

### Clients
- `GET /api/v1/clients` - Get all clients
- `GET /api/v1/clients/{client_id}` - Get client details

### Projects
- `GET /api/v1/projects` - Get all projects
- `GET /api/v1/projects/{project_id}` - Get project details

### Filters
- `GET /api/v1/filters` - Get filter options

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - Get marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item details

### Favorites
- `GET /api/v1/favorites` - Get user favorites
- `POST /api/v1/favorites` - Add a favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove a favorite

### User
- `GET /api/v1/user/profile` - Get current user profile

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`