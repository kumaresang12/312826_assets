# AI Marketplace API

API for AI Agent Marketplace - create, publish, and manage AI agents.

## Features

- **Tasks Management**: Get, filter, and update worklist tasks
- **Clients**: View all clients for filtering
- **Projects**: CRUD operations for projects with archiving
- **Agents**: Create, configure, publish, and manage AI agents
- **Knowledge Files**: Upload and manage agent knowledge base
- **Chats**: Create and manage chat sessions with agents
- **Favorites**: Save and manage favorite items
- **Notifications**: View and manage user notifications
- **Dashboard**: Get aggregated statistics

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
docker build -t ai-marketplace-api .

# Run the container
docker run -p 8000:8000 ai-marketplace-api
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

### Clients
- `GET /api/v1/clients` - List all clients

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `PATCH /api/v1/projects/{project_id}/archive` - Archive/unarchive

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/{agent_id}` - Get agent
- `PUT /api/v1/agents/{agent_id}` - Update agent
- `DELETE /api/v1/agents/{agent_id}` - Delete agent
- `POST /api/v1/agents/{agent_id}/publish` - Publish agent
- `POST /api/v1/agents/{agent_id}/preview` - Preview agent

### Knowledge Files
- `GET /api/v1/agents/{agent_id}/knowledge` - List knowledge files
- `POST /api/v1/agents/{agent_id}/knowledge` - Upload file
- `DELETE /api/v1/agents/{agent_id}/knowledge/{file_id}` - Delete file

### Models
- `GET /api/v1/models` - List available AI models

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive/unarchive

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Connectors
- `GET /api/v1/connectors` - List available connectors

### User
- `GET /api/v1/user/profile` - Get current user profile

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## Data Storage

This application uses in-memory storage. Data is seeded on startup with sample records and will be reset when the server restarts.