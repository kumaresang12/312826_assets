# AI Agent Marketplace & Creation Platform API

A FastAPI-based backend for creating, configuring, testing, and publishing custom AI agents with marketplace functionality.

## Features

- **Agent Management**: Create, configure, and manage AI agents
- **Intelligence Models**: Multiple AI model options with recommendations
- **Project Organization**: Group agents and files into projects
- **Chat System**: Interactive chat sessions with agents
- **Marketplace**: Discover and use published agents
- **Worklist**: Task management for agent-related work
- **Notifications**: Real-time notifications for important events
- **Connectors**: Integration with external services
- **Global Search**: Search across all entities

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

### Docker

1. Build the image:
```bash
docker build -t ai-agent-marketplace .
```

2. Run the container:
```bash
docker run -p 8000:8000 ai-agent-marketplace
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Users
- `GET /api/v1/users/me` - Get current user
- `GET /api/v1/users/{user_id}` - Get user by ID
- `PATCH /api/v1/users/{user_id}` - Update user

### Agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents` - List agents
- `GET /api/v1/agents/{agent_id}` - Get agent
- `PATCH /api/v1/agents/{agent_id}` - Update agent
- `DELETE /api/v1/agents/{agent_id}` - Delete agent
- `POST /api/v1/agents/{agent_id}/publish` - Publish agent
- `POST /api/v1/agents/{agent_id}/unpublish` - Unpublish agent
- `POST /api/v1/agents/{agent_id}/clone` - Clone agent
- `POST /api/v1/agents/{agent_id}/chat` - Chat with agent

### Agent AI Services
- `POST /api/v1/agents/{agent_id}/generate-instructions` - Generate instructions
- `POST /api/v1/agents/{agent_id}/improve-instructions` - Improve instructions
- `GET /api/v1/agents/{agent_id}/model-recommendation` - Get model recommendation

### Prompt Examples
- `GET /api/v1/agents/{agent_id}/prompt-examples` - List examples
- `POST /api/v1/agents/{agent_id}/prompt-examples` - Create example
- `PATCH /api/v1/agents/{agent_id}/prompt-examples/{example_id}` - Update example
- `DELETE /api/v1/agents/{agent_id}/prompt-examples/{example_id}` - Delete example

### Knowledge Files
- `GET /api/v1/agents/{agent_id}/knowledge-files` - List files
- `POST /api/v1/agents/{agent_id}/knowledge-files` - Upload file
- `DELETE /api/v1/agents/{agent_id}/knowledge-files/{file_id}` - Delete file

### Intelligence Models
- `GET /api/v1/intelligence-models` - List models
- `GET /api/v1/intelligence-models/{model_id}` - Get model

### Projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects` - List projects
- `GET /api/v1/projects/{project_id}` - Get project
- `PATCH /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats` - List chats
- `GET /api/v1/chats/{chat_id}` - Get chat
- `PATCH /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/archive` - Archive chat
- `POST /api/v1/chats/{chat_id}/unarchive` - Unarchive chat
- `POST /api/v1/chats/{chat_id}/clear` - Clear chat messages

### Chat Messages
- `GET /api/v1/chats/{chat_id}/messages` - List messages
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Marketplace
- `GET /api/v1/marketplace/agents` - List marketplace agents
- `GET /api/v1/marketplace/agents/{agent_id}` - Get marketplace agent

### Worklist
- `POST /api/v1/worklist` - Create worklist item
- `GET /api/v1/worklist` - List worklist items
- `GET /api/v1/worklist/{item_id}` - Get worklist item
- `PATCH /api/v1/worklist/{item_id}` - Update worklist item
- `DELETE /api/v1/worklist/{item_id}` - Delete worklist item

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Notifications
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/count` - Get unread count
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `POST /api/v1/notifications/read-all` - Mark all as read

### Connectors
- `GET /api/v1/connectors` - List connectors
- `POST /api/v1/connectors` - Create connector
- `GET /api/v1/connectors/{connector_id}` - Get connector
- `PATCH /api/v1/connectors/{connector_id}` - Update connector
- `DELETE /api/v1/connectors/{connector_id}` - Delete connector

### Files
- `POST /api/v1/files` - Upload file
- `GET /api/v1/files/{file_id}` - Get file
- `DELETE /api/v1/files/{file_id}` - Delete file

### Search
- `GET /api/v1/search` - Global search

## Data Storage

This application uses an in-memory data store for simplicity. Data is seeded automatically on startup and will be reset when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## License

MIT License