# Worklist API

API for managing user worklist tasks across projects and journeys.

## Features

- **Worklist Management**: View, filter, and manage assigned tasks
- **Client & Project Management**: CRUD operations for clients and projects
- **Dashboard**: Statistics and recent activity tracking
- **Marketplace**: Browse templates, accelerators, and tools
- **Favorites**: Save and manage favorite items
- **Chat**: AI chat sessions with project context
- **Notifications**: User notification system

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

3. Access the API at http://localhost:8000

### Docker

1. Build the image:
```bash
docker build -t worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Worklist
- `GET /api/v1/worklist/tasks` - Get tasks with filtering and pagination
- `GET /api/v1/worklist/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/worklist/tasks/{task_id}` - Get single task
- `PATCH /api/v1/worklist/tasks/{task_id}/status` - Update task status
- `GET /api/v1/worklist/filters` - Get available filter options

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

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - List items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/archive` - Archive chat
- `GET /api/v1/chats/archived` - List archived chats

### Users
- `GET /api/v1/users/me` - Get current user

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `POST /api/v1/notifications/read-all` - Mark all as read

### Health
- `GET /api/v1/health` - Health check

## Environment Variables

- `APP_BASE_PATH` - Optional base path for reverse proxy setups

## Data Storage

This application uses an in-memory store for data persistence. Data is seeded on startup with sample records and will be reset when the server restarts.