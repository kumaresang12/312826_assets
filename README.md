# My Worklist API

API for managing worklist tasks across projects and journeys.

## Quick Start

### Local Development

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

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
docker build -t my-worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 my-worklist-api
```

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Worklist Tasks
- `GET /api/v1/worklist/tasks` - Get all tasks with filtering and pagination
- `GET /api/v1/worklist/tasks/grouped` - Get tasks grouped by client and project
- `GET /api/v1/worklist/tasks/{task_id}` - Get a single task
- `PATCH /api/v1/worklist/tasks/{task_id}` - Update task status
- `GET /api/v1/worklist/filters` - Get available filter options

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get a client
- `PUT /api/v1/clients/{client_id}` - Update a client
- `DELETE /api/v1/clients/{client_id}` - Delete a client

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get a project
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Favorites
- `POST /api/v1/projects/{project_id}/favorite` - Add to favorites
- `DELETE /api/v1/projects/{project_id}/favorite` - Remove from favorites
- `GET /api/v1/favorites` - List favorite projects

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item details

### Chats
- `GET /api/v1/chats` - List user chats
- `POST /api/v1/chats` - Create a new chat
- `GET /api/v1/chats/{chat_id}` - Get a chat with messages
- `PATCH /api/v1/chats/{chat_id}` - Update a chat
- `DELETE /api/v1/chats/{chat_id}` - Delete a chat
- `POST /api/v1/chats/{chat_id}/messages` - Send a message
- `POST /api/v1/chats/{chat_id}/archive` - Archive a chat

### Users
- `GET /api/v1/users/me` - Get current user profile

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `POST /api/v1/notifications/read-all` - Mark all as read
- `GET /api/v1/notifications/count` - Get unread count

## Data Storage

This application uses an in-memory store for data persistence. Data is seeded automatically on startup with sample clients, projects, tasks, and other entities. Note that data is reset when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (default: empty)