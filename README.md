# Worklist Platform API

API for managing worklist tasks, projects, clients, and related platform features.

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
docker build -t worklist-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-platform
```

## API Documentation

Once running, access the interactive API docs at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Endpoints

### Tasks
- `GET /api/v1/tasks` - List all tasks
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client and project
- `GET /api/v1/tasks/{task_id}` - Get a single task
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get a client by ID

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get a project by ID
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project
- `POST /api/v1/projects/{project_id}/favorite` - Toggle favorite status
- `POST /api/v1/projects/{project_id}/archive` - Archive a project

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get a marketplace item
- `POST /api/v1/marketplace/items/{item_id}/favorite` - Toggle favorite status

### Favorites
- `GET /api/v1/favorites` - Get all favorited items

### Chats
- `GET /api/v1/chats` - List chat sessions
- `POST /api/v1/chats` - Create a new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete a chat
- `POST /api/v1/chats/{chat_id}/archive` - Archive a chat
- `POST /api/v1/chats/{chat_id}/messages` - Send a message

### Filter Options
- `GET /api/v1/filter-options` - Get available filter options

### User
- `GET /api/v1/user/profile` - Get current user profile

### Health
- `GET /api/v1/health` - Health check endpoint

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/app`)