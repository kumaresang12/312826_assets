# AI Marketplace API

API for AI Agent Marketplace - create, manage, and sell AI agents.

## Features

- **Task Management**: Worklist tasks with filtering, sorting, and pagination
- **Client Management**: List and search clients
- **Project Management**: CRUD operations for projects
- **AI Agents**: Create, manage, and publish AI agents
- **Knowledge Base**: Upload files to agent knowledge bases
- **Chat**: Chat with AI agents
- **Favorites**: Save favorite agents, chats, and projects
- **Notifications**: System notifications with read/unread tracking
- **Dashboard**: Aggregate statistics

## Quick Start

### Using Python

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

### Using Docker

```bash
# Build the image
docker build -t ai-marketplace-api .

# Run the container
docker run -p 8000:8000 ai-marketplace-api
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- OpenAPI JSON: http://localhost:8000/openapi.json

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Tasks
- `GET /api/v1/tasks` - List worklist tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List clients

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Agents
- `GET /api/v1/agents` - List AI agents
- `POST /api/v1/agents` - Create a new AI agent
- `GET /api/v1/agents/{agent_id}` - Get agent details
- `PUT /api/v1/agents/{agent_id}` - Update agent
- `DELETE /api/v1/agents/{agent_id}` - Delete agent
- `POST /api/v1/agents/{agent_id}/publish` - Publish agent to marketplace
- `POST /api/v1/agents/{agent_id}/knowledge` - Upload knowledge file
- `GET /api/v1/agents/{agent_id}/knowledge` - List knowledge files
- `DELETE /api/v1/agents/{agent_id}/knowledge/{file_id}` - Delete knowledge file
- `POST /api/v1/agents/{agent_id}/chat` - Chat with agent
- `POST /api/v1/agents/{agent_id}/generate-instructions` - Generate instructions

### AI Models
- `GET /api/v1/models` - List available AI models

### Chats
- `GET /api/v1/chats` - List chat sessions
- `POST /api/v1/chats` - Create new chat session
- `GET /api/v1/chats/{chat_id}` - Get chat details with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat session
- `POST /api/v1/chats/{chat_id}/archive` - Archive chat session

### Favorites
- `GET /api/v1/favorites` - List favorite items
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Connectors
- `GET /api/v1/connectors` - List available connectors

### User Profile
- `GET /api/v1/user/profile` - Get current user profile

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This API uses in-memory storage. Data is seeded on startup with sample records and persists only for the lifetime of the process.