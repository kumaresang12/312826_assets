# Reinvention.AI Platform API

API for AI agent creation platform with workspace management, chat functionality, and connector integrations.

## Features

- **Workspace Management**: Create and manage workspaces for organizing agents and projects
- **Agent Creation**: Build AI agents with custom instructions, intelligence models, and knowledge bases
- **Chat Functionality**: Interactive conversations with AI agents
- **Project Management**: Organize work into projects with file attachments
- **Connectors**: Integrate with external databases, APIs, and services
- **Marketplace**: Discover and install pre-built agents from the marketplace
- **Worklist**: Track tasks and assignments
- **Notifications**: Stay updated on important events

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
- `GET /api/v1/health` - Health check

### Users
- `GET /api/v1/users/me` - Get current user profile
- `PUT /api/v1/users/me` - Update current user profile

### Workspaces
- `GET /api/v1/workspaces` - List workspaces
- `POST /api/v1/workspaces` - Create workspace
- `GET /api/v1/workspaces/{id}` - Get workspace
- `PUT /api/v1/workspaces/{id}` - Update workspace
- `DELETE /api/v1/workspaces/{id}` - Delete workspace

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{id}` - Get project
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project
- `POST /api/v1/projects/{id}/archive` - Archive project

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/{id}` - Get agent
- `PUT /api/v1/agents/{id}` - Update agent
- `DELETE /api/v1/agents/{id}` - Delete agent
- `POST /api/v1/agents/{id}/publish` - Publish agent
- `POST /api/v1/agents/{id}/clone` - Clone agent

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{id}` - Get chat with messages
- `PUT /api/v1/chats/{id}` - Update chat
- `DELETE /api/v1/chats/{id}` - Delete chat
- `POST /api/v1/chats/{id}/archive` - Archive chat
- `POST /api/v1/chats/{id}/clear` - Clear chat messages

### Messages
- `GET /api/v1/messages` - List messages for a chat
- `POST /api/v1/messages` - Send message
- `GET /api/v1/messages/{id}` - Get message
- `POST /api/v1/messages/{id}/copy` - Copy message content
- `POST /api/v1/messages/{id}/feedback` - Submit message feedback

### Connectors
- `GET /api/v1/connectors` - List connectors
- `POST /api/v1/connectors` - Create connector
- `GET /api/v1/connectors/{id}` - Get connector
- `PUT /api/v1/connectors/{id}` - Update connector
- `DELETE /api/v1/connectors/{id}` - Delete connector
- `POST /api/v1/connectors/{id}/test` - Test connector

### Marketplace
- `GET /api/v1/marketplace` - List marketplace agents
- `GET /api/v1/marketplace/{id}` - Get marketplace agent
- `POST /api/v1/marketplace/{id}/install` - Install agent

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## Data Storage

This application uses an in-memory data store. All data is stored in memory and will be reset when the application restarts. Sample data is automatically seeded on startup.