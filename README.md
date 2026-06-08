# Worklist Platform API

API for managing worklist tasks, projects, clients, and marketplace items.

## Features

- **Tasks**: Manage worklist tasks with filtering, sorting, and completion tracking
- **Clients**: CRUD operations for client management
- **Projects**: Project management with client association
- **Marketplace**: Browse and favorite marketplace items
- **Dashboard**: View aggregated statistics
- **Notifications**: User notification management

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t worklist-platform .

# Run the container
docker run -p 8000:8000 worklist-platform
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PATCH /api/v1/tasks/{task_id}/complete` - Toggle task completion
- `GET /api/v1/tasks/filter-options` - Get filter dropdown options

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{client_id}` - Get client by ID
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get item by ID
- `PATCH /api/v1/marketplace/{item_id}/favorite` - Toggle favorite

### Favorites
- `GET /api/v1/favorites` - List favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

## Data Storage

This application uses an in-memory data store. Data persists for the lifetime of the process but is reset on restart. Sample data is automatically seeded on startup.

## Technology Stack

- **Framework**: FastAPI
- **Server**: Uvicorn
- **Validation**: Pydantic v2
- **Python**: 3.11+