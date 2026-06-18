# AI Marketplace API

API for AI Marketplace platform - agent creation, worklist management, projects, and chat functionality.

## Features

- **Task Management**: Worklist with filtering, sorting, and pagination
- **Project Management**: Create, update, archive, and delete projects
- **Chat System**: Conversation management with AI-powered responses
- **Agent Marketplace**: Create, configure, preview, and publish AI agents
- **Favorites & Notifications**: User engagement features
- **Dashboard Statistics**: Overview of user activity and metrics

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
- `GET /api/v1/tasks` - List tasks with filtering
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List clients

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `PATCH /api/v1/projects/{project_id}/archive` - Archive project

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/{agent_id}` - Get agent details
- `PUT /api/v1/agents/{agent_id}` - Update agent
- `DELETE /api/v1/agents/{agent_id}` - Delete agent
- `PUT /api/v1/agents/{agent_id}/instructions` - Update instructions
- `PUT /api/v1/agents/{agent_id}/intelligence` - Update intelligence settings
- `PUT /api/v1/agents/{agent_id}/knowledge` - Update knowledge base
- `POST /api/v1/agents/{agent_id}/preview` - Preview agent
- `POST /api/v1/agents/{agent_id}/publish` - Publish agent
- `POST /api/v1/agents/{agent_id}/clone` - Clone agent

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics

### Reference Data
- `GET /api/v1/connectors` - List connectors
- `GET /api/v1/models` - List AI models
- `POST /api/v1/files/upload` - Upload file
- `GET /api/v1/user/profile` - Get user profile

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for all routes | `` (empty) |

## Data Storage

This API uses an in-memory store for data persistence. Data is seeded on startup with sample records including:
- 3 clients
- 3 projects
- 4 tasks
- 3 AI models
- 4 connectors
- 3 agents
- 3 chats with messages
- 3 notifications
- 2 favorites
- 2 files