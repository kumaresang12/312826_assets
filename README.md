# Worklist API

API for managing user worklist tasks across projects and journeys.

## Features

- **Worklist Management**: View, filter, and manage tasks assigned to users
- **Client Management**: CRUD operations for clients
- **Project Management**: CRUD operations for projects with steps
- **Dashboard**: Statistics and recent activity feed
- **Marketplace**: Browse AI starters, templates, tools, and integrations
- **Favorites**: Save and manage favorite items
- **Chat**: AI-powered chat sessions with message history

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

### Health Check
- `GET /api/v1/health` - Service health status

### Worklist Tasks
- `GET /api/v1/worklist/tasks` - List tasks with filtering and pagination
- `GET /api/v1/worklist/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/worklist/tasks/{task_id}` - Get single task
- `PATCH /api/v1/worklist/tasks/{task_id}` - Update task status
- `GET /api/v1/worklist/filters` - Get filter options

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{client_id}` - Get client
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project with steps
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Dashboard
- `GET /api/v1/dashboard/stats` - Dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Recent activity feed

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Chats
- `GET /api/v1/chats` - List chat sessions
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PATCH /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### Users
- `GET /api/v1/users/me` - Get current user profile

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | `` |

## Data Storage

This application uses an in-memory data store. All data is lost when the application restarts. Sample seed data is automatically loaded on startup for demonstration purposes.