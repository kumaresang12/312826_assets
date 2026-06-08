# Worklist Platform API

API for managing worklist tasks, projects, marketplace items, and user preferences.

## Features

- **Worklist Management**: View, filter, sort, and update task status
- **Client Management**: CRUD operations for clients
- **Project Management**: CRUD operations for projects with archiving support
- **Dashboard**: Statistics and recent activity feed
- **Marketplace**: Browse AI starters, templates, integrations, and workflows
- **Favorites**: Save marketplace items for quick access
- **Notifications**: In-app notifications with read status tracking
- **Chats**: Chat session management with archiving

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t worklist-api .

# Run the container
docker run -p 8000:8000 worklist-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Worklist
- `GET /api/v1/worklist/tasks` - List tasks with filtering and pagination
- `GET /api/v1/worklist/tasks/grouped` - List tasks grouped by client/project
- `GET /api/v1/worklist/tasks/{task_id}` - Get single task
- `PATCH /api/v1/worklist/tasks/{task_id}` - Update task status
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
- `POST /api/v1/projects/{project_id}/archive` - Archive project

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity feed

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item

### Favorites
- `GET /api/v1/favorites` - List user's favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Notifications
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/unread-count` - Get unread count
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `POST /api/v1/notifications/mark-all-read` - Mark all as read

### Chats
- `GET /api/v1/chats` - List chat sessions
- `POST /api/v1/chats` - Create chat session
- `GET /api/v1/chats/{chat_id}` - Get chat session
- `DELETE /api/v1/chats/{chat_id}` - Delete chat session
- `POST /api/v1/chats/{chat_id}/archive` - Archive chat session

## Data Storage

This application uses in-memory storage for simplicity. All data is seeded on startup with sample data and will be reset when the server restarts.

## License

MIT