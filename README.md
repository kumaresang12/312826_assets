# Worklist Application API

API for managing tasks assigned to users across all projects and clients.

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
docker build -t worklist-app .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-app
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Worklist
- `GET /api/v1/worklist` - Get hierarchical worklist grouped by client and project
- `GET /api/v1/worklist/flat` - Get flat worklist view with sorting
- `GET /api/v1/worklist/filters` - Get available filter options

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List all clients
- `GET /api/v1/clients/{client_id}` - Get client details

### Projects
- `GET /api/v1/projects` - List all projects
- `GET /api/v1/projects/{project_id}` - Get project details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item details

### Favorites
- `GET /api/v1/favorites` - List user's favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove item from favorites

### User
- `GET /api/v1/users/me` - Get current user profile

### Chats
- `GET /api/v1/chats` - List user's chat sessions
- `POST /api/v1/chats` - Create new chat session
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat session
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive chat session
- `GET /api/v1/chats/archived` - List archived chats

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)