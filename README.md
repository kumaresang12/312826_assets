# AI Marketplace API

API for AI Marketplace platform - selling AI agents, managing projects, worklist tasks, and chat interactions.

## Features

- **Notifications**: Get and manage user notifications
- **Tasks (Worklist)**: Manage tasks with filtering, sorting, and pagination
- **Clients**: Client management for projects
- **Projects**: Full CRUD for project management
- **Chats**: Chat sessions with AI agents
- **Agents**: Create, configure, and publish AI agents to marketplace
- **Knowledge Files**: Upload knowledge documents to agents
- **Favorites**: Bookmark agents, projects, and chats
- **Dashboard**: Aggregated statistics
- **Connectors**: Available integrations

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

The API will be available at http://localhost:8000

### Using Docker

1. Build the image:
```bash
docker build -t ai-marketplace-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 ai-marketplace-api
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- OpenAPI JSON: http://localhost:8000/openapi.json

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Notifications
- `GET /api/v1/notifications` - Get user notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `GET /api/v1/notifications/count` - Get unread count

### Tasks
- `GET /api/v1/tasks` - List tasks with filters
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List all clients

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
- `POST /api/v1/chats/{chat_id}/messages` - Send message
- `POST /api/v1/chats/{chat_id}/messages/{message_id}/feedback` - Submit feedback
- `POST /api/v1/chats/{chat_id}/messages/{message_id}/copy` - Log copy action

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/{agent_id}` - Get agent
- `PUT /api/v1/agents/{agent_id}` - Update agent
- `DELETE /api/v1/agents/{agent_id}` - Delete agent
- `POST /api/v1/agents/{agent_id}/publish` - Publish agent
- `POST /api/v1/agents/{agent_id}/preview` - Preview agent
- `POST /api/v1/agents/{agent_id}/preview/clear` - Clear preview

### Agent Knowledge
- `GET /api/v1/agents/{agent_id}/knowledge` - List knowledge files
- `POST /api/v1/agents/{agent_id}/knowledge` - Upload file
- `DELETE /api/v1/agents/{agent_id}/knowledge/{file_id}` - Delete file

### Instructions
- `POST /api/v1/agents/instructions/generate` - Generate instructions
- `POST /api/v1/agents/instructions/improve` - Improve instructions

### Models
- `GET /api/v1/models` - List AI models
- `POST /api/v1/models/recommend` - Get model recommendation

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics

### Connectors
- `GET /api/v1/connectors` - List connectors

### User
- `GET /api/v1/user/profile` - Get user profile

### Archives
- `GET /api/v1/archives` - List archived items
- `POST /api/v1/archives/{archive_id}/restore` - Restore item

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | "" |