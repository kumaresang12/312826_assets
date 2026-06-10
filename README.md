# Reinvention.AI Platform API

API for managing worklist tasks, projects, clients, marketplace items, favorites, chats, and dashboard analytics.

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
docker build -t reinvention-ai-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 reinvention-ai-platform
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Tasks
- `GET /api/v1/tasks` - List worklist tasks with filtering and pagination
- `GET /api/v1/tasks/filters` - Get available filter options
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get client by ID
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `PATCH /api/v1/projects/{project_id}/archive` - Archive project

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get marketplace item details

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Chats
- `GET /api/v1/chats` - List user chats
- `POST /api/v1/chats` - Start a new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PUT /api/v1/chats/{chat_id}` - Update chat title
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity feed

### Notifications
- `GET /api/v1/notifications` - Get user notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### User
- `GET /api/v1/user/profile` - Get current user profile

## Data Storage

This application uses an in-memory data store. All data is seeded on startup and will be reset when the application restarts.