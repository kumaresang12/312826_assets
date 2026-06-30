# Reinvention.AI API

API for AI agent creation platform with chat, projects, and marketplace functionality.

## Features

- **User Management**: Current user profile
- **Projects**: Create, manage, and archive projects
- **Chats**: AI-powered conversations with message history
- **Agents**: Create, configure, and publish AI agents
- **Marketplace**: Browse and install pre-built agents
- **Worklist**: Task management with priorities and due dates
- **Notifications**: Real-time notifications for user actions
- **Connectors**: Integrate with external services
- **Dashboard**: Overview statistics and recent activity
- **Global Search**: Search across agents, chats, and projects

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

The API will be available at `http://localhost:8000`

### Using Docker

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
- `GET /api/v1/users/me` - Get current user profile

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{id}` - Get project
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project
- `PATCH /api/v1/projects/{id}/archive` - Archive project

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{id}` - Get chat with messages
- `PUT /api/v1/chats/{id}` - Update chat
- `DELETE /api/v1/chats/{id}` - Delete chat
- `PATCH /api/v1/chats/{id}/archive` - Archive chat
- `POST /api/v1/chats/{id}/messages` - Send message
- `PATCH /api/v1/chats/{chat_id}/messages/{message_id}/feedback` - Update feedback
- `POST /api/v1/chats/{chat_id}/messages/{message_id}/copy` - Copy message

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/{id}` - Get agent
- `PUT /api/v1/agents/{id}` - Update agent
- `DELETE /api/v1/agents/{id}` - Delete agent
- `PATCH /api/v1/agents/{id}/publish` - Publish agent
- `POST /api/v1/agents/{id}/preview` - Preview agent
- `DELETE /api/v1/agents/{id}/preview/clear` - Clear preview
- `POST /api/v1/agents/instructions/generate` - Generate instructions
- `POST /api/v1/agents/instructions/improve` - Improve instructions

### Templates & Models
- `GET /api/v1/instruction-templates` - List templates
- `GET /api/v1/instruction-templates/{id}` - Get template
- `GET /api/v1/ai-models` - List AI models
- `POST /api/v1/ai-models/{id}/recommend` - Get recommendation

### Knowledge Files
- `GET /api/v1/knowledge-files` - List files
- `POST /api/v1/knowledge-files` - Upload file
- `DELETE /api/v1/knowledge-files/{id}` - Delete file

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{id}` - Remove favorite

### Marketplace
- `GET /api/v1/marketplace/agents` - List marketplace agents
- `GET /api/v1/marketplace/agents/{id}` - Get marketplace agent
- `POST /api/v1/marketplace/agents/{id}/install` - Install agent

### Worklist
- `GET /api/v1/worklist` - List items
- `POST /api/v1/worklist` - Create item
- `GET /api/v1/worklist/{id}` - Get item
- `PUT /api/v1/worklist/{id}` - Update item
- `DELETE /api/v1/worklist/{id}` - Delete item
- `PATCH /api/v1/worklist/{id}/status` - Update status

### Notifications
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/count` - Get unread count
- `PATCH /api/v1/notifications/{id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Connectors
- `GET /api/v1/connectors` - List connectors
- `POST /api/v1/connectors/{id}/connect` - Connect

### Dashboard & Search
- `GET /api/v1/dashboard/stats` - Get statistics
- `GET /api/v1/search` - Global search

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## License

MIT