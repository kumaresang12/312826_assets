# AI Marketplace API

API for AI Marketplace platform with agent creation, worklist management, projects, and chat functionality.

## Features

- **Task Management**: Worklist with task assignment, filtering, and status tracking
- **Client Management**: Client listing and filtering
- **Project Management**: CRUD operations for projects with client associations
- **Agent Marketplace**: Create, publish, and manage AI agents
- **Chat System**: Real-time chat with AI agents
- **Favorites**: Save favorite agents, projects, and chats
- **Notifications**: User notification system
- **Dashboard**: Statistics and activity overview

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Run the application:

```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Using Docker

Build and run with Docker:

```bash
docker build -t ai-marketplace-api .
docker run -p 8000:8000 ai-marketplace-api
```

## API Documentation

Once running, access the interactive API documentation:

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
- `GET /api/v1/clients` - List clients

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/{agent_id}` - Get agent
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
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Connectors
- `GET /api/v1/connectors` - List available connectors

### Models
- `GET /api/v1/models` - List available AI models

### Files
- `POST /api/v1/files/upload` - Upload file

### Users
- `GET /api/v1/users/me` - Get current user

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample seed data is automatically loaded on startup.

## License

MIT License