# Worklist Management API

API for managing user worklist tasks across projects and journeys.

## Features

- **Worklist Tasks**: View, filter, search, and manage tasks assigned to the current user
- **Clients**: CRUD operations for client management
- **Projects**: Project management with favorites support
- **Dashboard**: Summary statistics and recent activity
- **Marketplace**: Browse AI starters, templates, and accelerators
- **Chat**: AI-powered chat sessions for project assistance

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

1. Build the image:
```bash
docker build -t worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Worklist Tasks
- `GET /api/v1/worklist/tasks` - Get paginated task list with filtering
- `GET /api/v1/worklist/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/worklist/tasks/{task_id}` - Get single task
- `PATCH /api/v1/worklist/tasks/{task_id}` - Update task status
- `GET /api/v1/worklist/filters` - Get available filter options

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create new client
- `GET /api/v1/clients/{client_id}` - Get client details
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create new project
- `GET /api/v1/projects/{project_id}` - Get project details with steps
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `POST /api/v1/projects/{project_id}/favorite` - Add to favorites
- `DELETE /api/v1/projects/{project_id}/favorite` - Remove from favorites
- `GET /api/v1/favorites` - Get favorite projects

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-tasks` - Get recent tasks

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

### Chat
- `GET /api/v1/chats` - List user's chat sessions
- `POST /api/v1/chats` - Create new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/archive` - Archive chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### User
- `GET /api/v1/users/me` - Get current user profile

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## Data Storage

This API uses an in-memory data store. Data is seeded with sample records on startup and will be reset when the server restarts.