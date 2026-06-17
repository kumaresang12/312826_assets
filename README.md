# AI Marketplace API

A comprehensive API for an AI Marketplace platform with agent creation, worklist management, and project collaboration.

## Features

- **Task Management**: Worklist with filtering, sorting, and status tracking
- **Client Management**: Client records with industry classification
- **Project Management**: Full project lifecycle management
- **Agent Marketplace**: Create, publish, and preview AI agents
- **Chat System**: Conversational interface with AI agents
- **Favorites**: Bookmark agents, projects, and chats
- **Notifications**: Real-time notification system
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
docker build -t ai-marketplace-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 ai-marketplace-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{client_id}` - Get client details

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/{agent_id}` - Get agent details
- `PUT /api/v1/agents/{agent_id}` - Update agent
- `DELETE /api/v1/agents/{agent_id}` - Delete agent
- `POST /api/v1/agents/{agent_id}/publish` - Publish agent
- `POST /api/v1/agents/{agent_id}/preview` - Preview agent

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PATCH /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `POST /api/v1/notifications/read-all` - Mark all as read

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Support
- `GET /api/v1/connectors` - List connectors
- `GET /api/v1/models` - List AI models
- `POST /api/v1/files/upload` - Upload file
- `GET /api/v1/user/profile` - Get user profile

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Data Storage

This API uses in-memory storage for demonstration purposes. Data is seeded on startup and persists for the lifetime of the process.