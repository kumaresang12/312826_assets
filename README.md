# Help and Support Application API

API for FAQ management, support guides, agent creation, worklist tasks, projects, and chat functionality.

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

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t help-support-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 help-support-api
```

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### FAQs
- `GET /api/v1/faqs` - List FAQs with search, filter, and pagination
- `POST /api/v1/faqs` - Create a new FAQ
- `GET /api/v1/faqs/{id}` - Get FAQ by ID
- `PUT /api/v1/faqs/{id}` - Update FAQ
- `DELETE /api/v1/faqs/{id}` - Delete FAQ

### Support Guides
- `GET /api/v1/support-guides` - List support guides
- `POST /api/v1/support-guides` - Create a new support guide
- `GET /api/v1/support-guides/{id}` - Get support guide by ID
- `PUT /api/v1/support-guides/{id}` - Update support guide
- `DELETE /api/v1/support-guides/{id}` - Delete support guide

### Tasks
- `GET /api/v1/tasks` - List worklist tasks
- `GET /api/v1/tasks/{id}` - Get task by ID
- `PATCH /api/v1/tasks/{id}` - Update task status

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{id}` - Get project by ID
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project

### Clients
- `GET /api/v1/clients` - List clients

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create a new agent
- `GET /api/v1/agents/{id}` - Get agent by ID
- `PUT /api/v1/agents/{id}` - Update agent
- `DELETE /api/v1/agents/{id}` - Delete agent
- `POST /api/v1/agents/{id}/publish` - Publish an agent
- `POST /api/v1/agents/{id}/knowledge` - Upload knowledge file
- `GET /api/v1/agents/{id}/knowledge` - List knowledge files
- `DELETE /api/v1/agents/{agent_id}/knowledge/{file_id}` - Delete knowledge file
- `POST /api/v1/agents/{id}/preview` - Preview agent chat

### Chats
- `GET /api/v1/chats` - List chat sessions
- `POST /api/v1/chats` - Create a new chat
- `GET /api/v1/chats/{id}` - Get chat with messages
- `PATCH /api/v1/chats/{id}` - Update chat
- `DELETE /api/v1/chats/{id}` - Delete chat
- `POST /api/v1/chats/{id}/messages` - Send a message
- `POST /api/v1/chats/{chat_id}/messages/{message_id}/feedback` - Submit message feedback

### AI Models
- `GET /api/v1/models` - List available AI models

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{id}` - Remove favorite

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{id}/read` - Mark notification as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Marketplace
- `GET /api/v1/marketplace/agents` - List marketplace agents
- `POST /api/v1/marketplace/agents/{id}/install` - Install agent from marketplace

### Connectors
- `GET /api/v1/connectors` - List available connectors

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional)