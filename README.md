# AI Worklist & Task Management API

API for managing AI workflow tasks, projects, and team coordination.

## Features

- **Task Management**: Create, view, update, and export tasks with filtering and pagination
- **Project Management**: Full CRUD operations for projects with client associations
- **Chat System**: AI conversation sessions with message history
- **Favorites**: Bookmark projects and chats for quick access
- **Marketplace**: Browse AI models, templates, tools, and accelerators
- **Dashboard**: Aggregated statistics and recent activity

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t ai-worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 ai-worklist-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - API health status

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status
- `GET /api/v1/tasks/export` - Export tasks to CSV/JSON

### Clients
- `GET /api/v1/clients` - List clients
- `GET /api/v1/clients/{client_id}` - Get client details

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Archive project
- `GET /api/v1/projects/recent` - Get recent projects

### Steps
- `GET /api/v1/steps` - List workflow steps

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PATCH /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `GET /api/v1/chats/recent` - Get recent chats
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### User
- `GET /api/v1/users/me` - Get current user
- `PATCH /api/v1/users/me` - Update preferences

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

### Archives
- `GET /api/v1/archives` - List archived items
- `POST /api/v1/archives/{archive_id}/restore` - Restore archived item

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## Data Storage

This API uses in-memory storage for simplicity. Data is seeded on startup with sample records and persists only for the lifetime of the process.