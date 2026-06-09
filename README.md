# Worklist Platform API

API for managing worklist tasks, projects, marketplace items, and related resources.

## Features

- **Worklist Management**: View and manage tasks with filtering, sorting, and grouping
- **Client & Project Management**: Full CRUD operations for clients and projects
- **Marketplace**: Browse and favorite marketplace items
- **Chat System**: Create and manage chat conversations
- **Notifications**: Track and manage notifications
- **Dashboard**: View summary statistics and recent activity

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

```bash
# Build the image
docker build -t worklist-platform-api .

# Run the container
docker run -p 8000:8000 worklist-platform-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Worklist Tasks
- `GET /api/v1/worklist/tasks` - List tasks with filtering and pagination
- `GET /api/v1/worklist/tasks/{task_id}` - Get single task
- `PATCH /api/v1/worklist/tasks/{task_id}/status` - Update task status
- `GET /api/v1/worklist/grouped` - Get tasks grouped by client/project
- `GET /api/v1/worklist/filter-options` - Get available filter options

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
- `PATCH /api/v1/projects/{project_id}/favorite` - Toggle favorite

### Dashboard
- `GET /api/v1/dashboard/summary` - Get summary statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity feed

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item
- `PATCH /api/v1/marketplace/items/{item_id}/favorite` - Toggle favorite

### Favorites
- `GET /api/v1/favorites` - Get all favorited items

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat
- `PUT /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Toggle archive

### Notifications
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/unread-count` - Get unread count
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `POST /api/v1/notifications/mark-all-read` - Mark all as read

## Data Storage

This application uses in-memory storage. Data is pre-seeded on startup with sample clients, projects, tasks, marketplace items, chats, and notifications. Data will be reset when the server restarts.