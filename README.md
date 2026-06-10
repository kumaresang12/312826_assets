# Reinvention.AI Worklist API

API for managing worklist tasks, projects, clients, and related entities for the Reinvention.AI platform.

## Features

- **Tasks Management**: Create, view, update, and filter worklist tasks with support for grouping by client/project
- **Clients**: Full CRUD operations for client management
- **Projects**: Project management with favorite toggling and status tracking
- **Dashboard**: Statistics and recent activity feed
- **Marketplace**: Browse and install AI starters, templates, integrations, and tools
- **Favorites**: Save favorite projects, marketplace items, and chats
- **Chats**: AI-powered chat sessions with message history
- **Notifications**: User notification management with read/unread tracking
- **User Profile & Preferences**: Customizable user settings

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

4. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t reinvention-worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 reinvention-worklist-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - API health status

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering, sorting, and pagination
- `GET /api/v1/tasks/grouped` - List tasks grouped by client and project
- `GET /api/v1/tasks/filters` - Get available filter options
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{client_id}` - Get client
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `POST /api/v1/projects/{project_id}/favorite` - Toggle favorite

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item
- `POST /api/v1/marketplace/items/{item_id}/install` - Install item

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat
- `PUT /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/archive` - Toggle archive
- `GET /api/v1/chats/{chat_id}/messages` - Get messages
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `POST /api/v1/notifications/read-all` - Mark all as read

### User
- `GET /api/v1/user/profile` - Get user profile
- `PUT /api/v1/user/profile` - Update user profile
- `GET /api/v1/user/preferences` - Get user preferences
- `PUT /api/v1/user/preferences` - Update user preferences

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Technology Stack

- **Framework**: FastAPI
- **Server**: Uvicorn
- **Validation**: Pydantic v2
- **Storage**: In-memory (no database required)
- **Python**: 3.11+