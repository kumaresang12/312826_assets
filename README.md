# Worklist Management API

API for task creation, assignment, and worklist management across projects.

## Features

- Task management with assignments, priorities, and due dates
- Project and client organization
- Team member management
- Chat/AI assistant integration
- Marketplace for templates and tools
- Notifications system
- Dashboard with statistics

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

3. Access the API at `http://localhost:8000`

### Using Docker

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
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task
- `PATCH /api/v1/tasks/{task_id}/complete` - Mark task as completed
- `POST /api/v1/tasks/assign` - Bulk assign tasks

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create a project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create a client

### Users
- `GET /api/v1/users/me` - Get current user
- `GET /api/v1/users/team` - List team members

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Chats
- `GET /api/v1/chats` - List chat sessions
- `POST /api/v1/chats` - Create a chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete a chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive/unarchive chat
- `POST /api/v1/chats/{chat_id}/messages` - Send a message

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Health
- `GET /api/v1/health` - Health check endpoint

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes

## Data Storage

This API uses in-memory storage. All data is reset when the server restarts.
Sample data is automatically seeded on startup.