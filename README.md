# Reinvention.AI API

API for AI agent creation platform with marketplace, projects, and chat functionality.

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

Or with uvicorn directly:
```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t reinvention-ai-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 reinvention-ai-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Users
- `GET /api/v1/users/me` - Get current user
- `PUT /api/v1/users/me` - Update current user

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/{agent_id}` - Get agent
- `PUT /api/v1/agents/{agent_id}` - Update agent
- `DELETE /api/v1/agents/{agent_id}` - Delete agent
- `POST /api/v1/agents/{agent_id}/publish` - Publish agent
- `POST /api/v1/agents/{agent_id}/clone` - Clone agent
- `POST /api/v1/agents/{agent_id}/archive` - Archive agent
- `POST /api/v1/agents/instructions/generate` - Generate instructions
- `POST /api/v1/agents/instructions/improve` - Improve instructions
- `POST /api/v1/agents/model-recommendation` - Get model recommendation

### AI Models
- `GET /api/v1/ai-models` - List AI models

### Instruction Templates
- `GET /api/v1/instruction-templates` - List templates

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PUT /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/archive` - Archive chat

### Messages
- `GET /api/v1/chats/{chat_id}/messages` - List messages
- `POST /api/v1/chats/{chat_id}/messages` - Send message
- `POST /api/v1/chats/{chat_id}/messages/{message_id}/feedback` - Submit feedback
- `POST /api/v1/chats/{chat_id}/messages/{message_id}/copy` - Copy message

### Files
- `GET /api/v1/files` - List files
- `POST /api/v1/files` - Upload file
- `GET /api/v1/files/{file_id}` - Get file metadata
- `DELETE /api/v1/files/{file_id}` - Delete file
- `GET /api/v1/files/{file_id}/download` - Download file

### Marketplace
- `GET /api/v1/marketplace/agents` - List marketplace agents
- `GET /api/v1/marketplace/agents/{agent_id}` - Get marketplace agent

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Connectors
- `GET /api/v1/connectors` - List connectors
- `POST /api/v1/connectors` - Create connector
- `GET /api/v1/connectors/{connector_id}` - Get connector
- `PUT /api/v1/connectors/{connector_id}` - Update connector
- `DELETE /api/v1/connectors/{connector_id}` - Delete connector
- `POST /api/v1/connectors/{connector_id}/test` - Test connector

### Notifications
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/unread-count` - Get unread count
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `POST /api/v1/notifications/mark-all-read` - Mark all as read

### Worklist
- `GET /api/v1/worklist` - List worklist items
- `POST /api/v1/worklist` - Create worklist item
- `GET /api/v1/worklist/{item_id}` - Get worklist item
- `PUT /api/v1/worklist/{item_id}` - Update worklist item
- `DELETE /api/v1/worklist/{item_id}` - Delete worklist item

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional, default: empty)