# My Worklist API

API for managing worklist tasks, projects, clients, and user workflows.

## Features

- Worklist task management with filtering, sorting, and pagination
- Client and project management
- Dashboard with statistics and recent activity
- Marketplace items browsing
- Chat conversations with AI assistant
- User notifications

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

The API will be available at `http://localhost:8000`.

### Using Docker

1. Build the image:
```bash
docker build -t my-worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 my-worklist-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Worklist Tasks
- `GET /api/v1/worklist/tasks` - Get worklist tasks (with filtering, sorting, pagination)
- `GET /api/v1/worklist/tasks/grouped` - Get tasks grouped by client and project
- `GET /api/v1/worklist/tasks/{task_id}` - Get a single task
- `PATCH /api/v1/worklist/tasks/{task_id}` - Update task status
- `GET /api/v1/worklist/filters` - Get filter options

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get client by ID
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project with journeys and steps
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `POST /api/v1/projects/{project_id}/favorite` - Toggle favorite status
- `POST /api/v1/projects/{project_id}/archive` - Archive/unarchive project

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item details

### Chats
- `GET /api/v1/chats` - List chat conversations
- `POST /api/v1/chats` - Create new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/archive` - Archive/unarchive chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### Users
- `GET /api/v1/users/me` - Get current user profile
- `PUT /api/v1/users/me` - Update current user profile

### Notifications
- `GET /api/v1/notifications` - Get notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark notification as read
- `POST /api/v1/notifications/read-all` - Mark all notifications as read

## Data Storage

This application uses an in-memory data store. All data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional, defaults to empty)