# My Worklist API

API for managing user worklist tasks across projects and journeys.

## Features

- **Worklist Tasks**: Manage and track tasks assigned to users across projects
- **Clients & Projects**: Organize work by clients and projects
- **Dashboard**: View statistics and recent activity
- **Marketplace**: Browse AI starters, templates, tools, and integrations
- **Favorites**: Bookmark frequently accessed items
- **Chat**: AI-powered chat sessions with project context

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

4. View API documentation at `http://localhost:8000/docs`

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
- `GET /api/v1/health` - Check API health status

### Worklist Tasks
- `GET /api/v1/worklist/tasks` - Get paginated list of tasks
- `GET /api/v1/worklist/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/worklist/tasks/{task_id}` - Get single task details
- `PATCH /api/v1/worklist/tasks/{task_id}` - Update task status
- `GET /api/v1/worklist/filters` - Get available filter options

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get client details
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details with steps
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity feed

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Chats
- `GET /api/v1/chats` - List chat sessions
- `POST /api/v1/chats` - Create new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PATCH /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### User
- `GET /api/v1/users/me` - Get current user profile

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## Data Storage

This API uses in-memory storage for demonstration purposes. Data is seeded automatically on startup with sample clients, projects, tasks, and marketplace items. Data will be reset when the application restarts.

## Technology Stack

- **Python 3.11+**
- **FastAPI** - Modern web framework
- **Pydantic v2** - Data validation
- **Uvicorn** - ASGI server