# AI Marketplace API

API for AI Marketplace platform - agent creation, marketplace, worklist, and project management.

## Features

- **Tasks/Worklist**: Manage and track work items assigned to users
- **Projects**: Create and manage projects with client associations
- **Agents**: Build, configure, and publish AI agents to the marketplace
- **Chats**: Interact with AI agents through conversations
- **Favorites**: Save favorite agents and projects
- **Notifications**: Receive system and task notifications
- **Dashboard**: View statistics and recent activity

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

### Health Check
- `GET /api/v1/health` - Service health status

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List all clients

### Projects
- `GET /api/v1/projects` - List projects with filtering
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `PATCH /api/v1/projects/{project_id}/archive` - Archive project

### Agents
- `GET /api/v1/agents` - List agents in marketplace
- `POST /api/v1/agents` - Create a new agent
- `GET /api/v1/agents/{agent_id}` - Get agent details
- `PUT /api/v1/agents/{agent_id}` - Update agent
- `DELETE /api/v1/agents/{agent_id}` - Delete agent
- `PATCH /api/v1/agents/{agent_id}/publish` - Publish agent
- `POST /api/v1/agents/{agent_id}/clone` - Clone agent
- `POST /api/v1/agents/{agent_id}/preview` - Test agent

### Agent Knowledge
- `GET /api/v1/agents/{agent_id}/knowledge` - List knowledge files
- `POST /api/v1/agents/{agent_id}/knowledge` - Upload knowledge file
- `DELETE /api/v1/agents/{agent_id}/knowledge/{file_id}` - Delete knowledge file

### Chats
- `GET /api/v1/chats` - List user chats
- `POST /api/v1/chats` - Start new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message
- `POST /api/v1/chats/{chat_id}/messages/{message_id}/feedback` - Submit feedback
- `POST /api/v1/chats/{chat_id}/messages/{message_id}/copy` - Log copy action

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Reference Data
- `GET /api/v1/connectors` - Available data connectors
- `GET /api/v1/ai-models` - Available AI models
- `GET /api/v1/instruction-templates` - Agent instruction templates
- `POST /api/v1/instructions/generate` - AI-generate instructions
- `POST /api/v1/instructions/improve` - AI-improve instructions

### Dashboard & Search
- `GET /api/v1/dashboard/stats` - Dashboard statistics
- `GET /api/v1/global-search?q=query` - Global search

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## Data Storage

This application uses in-memory storage for demonstration purposes. Data is seeded on startup and persists for the lifetime of the process.