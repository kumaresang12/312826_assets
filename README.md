# Worklist API

API for managing user worklist tasks across projects and journeys.

## Features

- Worklist task management with filtering, sorting, and pagination
- Client and project management
- Dashboard summary with task statistics
- Marketplace items catalog
- User favorites
- AI chat conversations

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

Once running, access:
- OpenAPI docs: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Worklist Tasks
- `GET /api/v1/worklist/tasks` - List tasks (supports filtering, sorting, pagination)
- `GET /api/v1/worklist/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/worklist/tasks/{task_id}` - Get task details
- `PATCH /api/v1/worklist/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List clients

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project details

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard statistics

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Chats
- `GET /api/v1/chats` - List chats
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
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This application uses in-memory storage. All data is lost when the application restarts. Sample data is automatically seeded on startup.