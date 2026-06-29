# Reinvention.AI Agent Creation Platform API

API for managing AI agents, workspaces, chats, projects, and user workflows.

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

Or with uvicorn directly:
```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

3. Access the API:
- API Base URL: http://localhost:8000/api/v1
- Health Check: http://localhost:8000/api/v1/health
- OpenAPI Docs: http://localhost:8000/docs

### Docker

1. Build the image:
```bash
docker build -t reinvention-ai-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 reinvention-ai-platform
```

## API Endpoints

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
- `POST /api/v1/projects/{id}/favorite` - Toggle favorite
- `POST /api/v1/projects/{id}/archive` - Toggle archive

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{id}` - Get chat with messages
- `PUT /api/v1/chats/{id}` - Update chat
- `DELETE /api/v1/chats/{id}` - Delete chat
- `POST /api/v1/chats/{id}/archive` - Toggle archive
- `POST /api/v1/chats/{id}/messages` - Send message
- `POST /api/v1/chats/{id}/messages/{msg_id}/feedback` - Submit feedback
- `POST /api/v1/chats/{id}/messages/{msg_id}/copy` - Copy message

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/{id}` - Get agent details
- `PUT /api/v1/agents/{id}` - Update agent
- `DELETE /api/v1/agents/{id}` - Delete agent
- `POST /api/v1/agents/{id}/publish` - Publish agent
- `POST /api/v1/agents/{id}/preview` - Preview chat
- `POST /api/v1/agents/{id}/preview/clear` - Clear preview
- `POST /api/v1/agents/{id}/favorite` - Toggle favorite
- `POST /api/v1/agents/{id}/clone` - Clone agent

### Knowledge Files
- `GET /api/v1/agents/{id}/knowledge-files` - List files
- `POST /api/v1/agents/{id}/knowledge-files` - Upload file
- `DELETE /api/v1/agents/{id}/knowledge-files/{file_id}` - Delete file

### Example Prompts
- `GET /api/v1/agents/{id}/example-prompts` - List prompts
- `POST /api/v1/agents/{id}/example-prompts` - Create prompt
- `PUT /api/v1/agents/{id}/example-prompts/{prompt_id}` - Update prompt
- `DELETE /api/v1/agents/{id}/example-prompts/{prompt_id}` - Delete prompt
- `PATCH /api/v1/agents/{id}/example-prompts/{prompt_id}/visibility` - Toggle visibility

### Intelligence Models
- `GET /api/v1/intelligence-models` - List models
- `GET /api/v1/intelligence-models/{id}` - Get model details

### Instructions
- `GET /api/v1/instruction-templates` - List templates
- `POST /api/v1/instructions/generate` - Generate instructions
- `POST /api/v1/instructions/improve` - Improve instructions

### Connectors
- `GET /api/v1/connectors` - List connectors
- `GET /api/v1/connectors/{id}` - Get connector
- `POST /api/v1/connectors/{id}/connect` - Connect
- `POST /api/v1/connectors/{id}/disconnect` - Disconnect

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics

### Worklist
- `GET /api/v1/worklist` - List items
- `POST /api/v1/worklist` - Create item
- `GET /api/v1/worklist/{id}` - Get item
- `PUT /api/v1/worklist/{id}` - Update item
- `DELETE /api/v1/worklist/{id}` - Delete item
- `PATCH /api/v1/worklist/{id}/status` - Update status

### Marketplace
- `GET /api/v1/marketplace` - List marketplace agents
- `GET /api/v1/marketplace/{id}` - Get agent details
- `POST /api/v1/marketplace/{id}/install` - Install agent

### Favorites
- `GET /api/v1/favorites` - List favorites

### Notifications
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/count` - Get unread count
- `PATCH /api/v1/notifications/{id}/read` - Mark as read
- `POST /api/v1/notifications/read-all` - Mark all as read

### Files
- `POST /api/v1/files/upload` - Upload file

### Search
- `GET /api/v1/search` - Global search

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## Data Storage

This application uses an in-memory data store. All data is reset when the server restarts. Sample data is automatically seeded on startup.