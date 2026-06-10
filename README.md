# Reinvention.AI Platform API

API for managing worklist tasks, projects, clients, marketplace items, favorites, and dashboard analytics across the Reinvention.AI platform.

## Features

- **Tasks Management**: Create, update, and manage worklist tasks with filtering, sorting, and grouping capabilities
- **Clients & Projects**: Full CRUD operations for clients and projects with relationship management
- **Marketplace**: Browse and search AI tools, templates, accelerators, and integrations
- **Favorites**: Save and manage favorite items across different entity types
- **Dashboard**: View aggregated statistics and recent activity
- **Chat**: AI-powered chat sessions with conversation history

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

### Using Docker

1. Build the image:
```bash
docker build -t reinvention-ai-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 reinvention-ai-platform
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check endpoint

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client and project
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{client_id}` - Get client details
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get marketplace item details

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Chats
- `GET /api/v1/chats` - List chat sessions
- `POST /api/v1/chats` - Create chat session
- `GET /api/v1/chats/{chat_id}` - Get chat details with messages
- `PATCH /api/v1/chats/{chat_id}` - Update chat session
- `DELETE /api/v1/chats/{chat_id}` - Delete chat session
- `POST /api/v1/chats/{chat_id}/messages` - Send message in chat

### Filter Options
- `GET /api/v1/filter-options` - Get filter options for worklist

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | `` (empty) |

## Technology Stack

- **Framework**: FastAPI
- **Server**: Uvicorn
- **Validation**: Pydantic v2
- **Storage**: In-memory (dict-based)