# Worklist Platform API

API for managing worklist tasks, projects, marketplace items, and user favorites.

## Features

- **Tasks**: Manage worklist tasks with filtering, sorting, and pagination
- **Clients**: CRUD operations for client management
- **Projects**: CRUD operations for project management with client association
- **Marketplace**: Browse and manage marketplace items (solutions, templates, assets)
- **Favorites**: Add/remove items to favorites
- **Notifications**: View and manage user notifications
- **Dashboard**: View summary statistics and recent tasks

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t worklist-platform-api .

# Run the container
docker run -p 8000:8000 worklist-platform-api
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
- `PATCH /api/v1/tasks/{task_id}` - Update task status
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/tasks/filter-options` - Get available filter options

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get client by ID
- `PUT /api/v1/clients/{client_id}` - Update a client
- `DELETE /api/v1/clients/{client_id}` - Delete a client

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-tasks` - Get recent tasks

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `POST /api/v1/marketplace` - Create a marketplace item
- `GET /api/v1/marketplace/{item_id}` - Get marketplace item by ID
- `PUT /api/v1/marketplace/{item_id}` - Update a marketplace item
- `DELETE /api/v1/marketplace/{item_id}` - Delete a marketplace item

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites
- `GET /api/v1/favorites/check` - Check if item is favorited

### Notifications
- `GET /api/v1/notifications` - Get user notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read
- `GET /api/v1/notifications/unread-count` - Get unread count

## Data Storage

This API uses in-memory storage. Data is seeded with sample records on startup and will be reset when the server restarts.