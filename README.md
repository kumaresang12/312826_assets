# Worklist Management API

API for managing user worklist tasks across projects and journeys.

## Features

- **Worklist Management**: View, filter, and manage tasks assigned to users
- **Client Management**: CRUD operations for clients
- **Project Management**: CRUD operations for projects with favorites support
- **Dashboard**: Summary statistics and recent tasks
- **Marketplace**: Browse AI starters, templates, tools, and integrations
- **Chat**: AI-powered chat sessions linked to projects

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

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Worklist
- `GET /api/v1/worklist/tasks` - Get paginated worklist tasks
- `GET /api/v1/worklist/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/worklist/tasks/{task_id}` - Get single task
- `PATCH /api/v1/worklist/tasks/{task_id}` - Update task status
- `GET /api/v1/worklist/filters` - Get filter options

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{client_id}` - Get client
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `POST /api/v1/projects/{project_id}/favorite` - Add to favorites
- `DELETE /api/v1/projects/{project_id}/favorite` - Remove from favorites

### Favorites
- `GET /api/v1/favorites` - Get favorite projects

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary
- `GET /api/v1/dashboard/recent-tasks` - Get recent tasks

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PATCH /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### User
- `GET /api/v1/users/me` - Get current user profile

## API Documentation

Once running, access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## Data Storage

This application uses an in-memory store for data persistence. Data is seeded on startup with sample clients, projects, tasks, and other entities for demonstration purposes.

**Note**: All data is lost when the application restarts.