# Worklist Application API

API for managing tasks assigned to users across all projects and clients in a hierarchical structure.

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

The API will be available at http://localhost:8000

### Docker

Build and run with Docker:

```bash
docker build -t worklist-app .
docker run -p 8000:8000 worklist-app
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Users
- `GET /api/v1/users/me` - Get current user

### Clients
- `GET /api/v1/clients` - List clients
- `GET /api/v1/clients/{client_id}` - Get client details

### Projects
- `GET /api/v1/projects` - List projects
- `GET /api/v1/projects/{project_id}` - Get project details

### Steps
- `GET /api/v1/steps` - List steps

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status
- `POST /api/v1/tasks/{task_id}/complete` - Mark task as completed

### Worklist
- `GET /api/v1/worklist` - Get hierarchical worklist
- `GET /api/v1/worklist/flat` - Get flat worklist view
- `GET /api/v1/worklist/filters` - Get available filter options

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-tasks` - Get recent tasks
- `GET /api/v1/dashboard/tasks-by-status` - Get task counts by status

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item details

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PATCH /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/archive` - Archive chat

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)