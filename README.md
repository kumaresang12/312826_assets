# Reinvention.AI Worklist API

API for managing worklist tasks, projects, clients, and related platform features.

## Features

- **Task Management**: View, filter, sort, and complete worklist tasks
- **Client Management**: CRUD operations for clients
- **Project Management**: CRUD operations for projects with archiving support
- **Dashboard**: Statistics and recent activity tracking
- **Marketplace**: Browse AI starters, templates, tools, and integrations
- **Favorites**: Save and manage favorite items
- **Chat**: AI-powered chat sessions with project context
- **Notifications**: User notification system with read/unread tracking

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

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t reinvention-worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 reinvention-worklist-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering, sorting, pagination
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/tasks/filters` - Get available filter options
- `GET /api/v1/tasks/{task_id}` - Get single task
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
- `PATCH /api/v1/projects/{project_id}/archive` - Archive project

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PUT /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### User
- `GET /api/v1/user/profile` - Get user profile

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

## Data Storage

This application uses an in-memory data store. Data persists for the lifetime of the process but is reset on restart. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path for static file serving (default: empty)