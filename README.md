# AIRE Worklist API

AI-Powered Enterprise Worklist Management API for managing tasks, projects, clients, and AI-powered chat functionality.

## Features

- **Worklist Management**: View, filter, sort, and export tasks assigned to you
- **Task Management**: Track task status and mark tasks as completed
- **Project Management**: Create, update, and manage projects with steps and tasks
- **Client Management**: Manage client information and relationships
- **AI Chat**: AI-powered chat conversations with context-aware responses
- **Prompt Library**: Access pre-built prompts for common workflows
- **Favorites**: Save frequently accessed items for quick access
- **Notifications**: Stay informed about task assignments and updates
- **Marketplace**: Browse templates, agents, integrations, and workflows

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
docker build -t aire-worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 aire-worklist-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Worklist
- `GET /api/v1/worklist` - Get user worklist with filtering
- `GET /api/v1/worklist/export` - Export worklist as CSV or JSON

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status
- `POST /api/v1/tasks/{task_id}/complete` - Mark task as completed

### Clients
- `GET /api/v1/clients` - List clients
- `GET /api/v1/clients/{client_id}` - Get client details

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Archive project

### Steps
- `GET /api/v1/steps` - List workflow steps

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/recent` - Get recent chats
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PATCH /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message
- `POST /api/v1/chats/{chat_id}/archive` - Archive chat

### Prompts
- `GET /api/v1/prompts` - Get prompt library

### Users
- `GET /api/v1/users/me` - Get current user profile

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get marketplace item details

### Notifications
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/count` - Get unread count
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This API uses an in-memory store for demonstration purposes. Data is seeded automatically on startup with sample clients, projects, tasks, and other entities.

**Note**: Data is not persisted between restarts.