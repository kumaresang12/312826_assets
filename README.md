# Worklist API

API for managing user worklist tasks across projects and journeys.

## Quick Start

### Local Development

1. Create virtual environment:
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

### Docker

Build and run with Docker:

```bash
docker build -t worklist-api .
docker run -p 8000:8000 worklist-api
```

## API Documentation

Once running, access the interactive API documentation:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Tasks
- `GET /api/v1/tasks` - Get paginated list of tasks
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client and project
- `GET /api/v1/tasks/{task_id}` - Get a single task
- `PATCH /api/v1/tasks/{task_id}` - Update task status
- `GET /api/v1/tasks/export` - Export tasks to CSV

### Clients & Projects
- `GET /api/v1/clients` - Get list of clients for filtering
- `GET /api/v1/projects` - Get list of projects for filtering

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity feed

### Marketplace
- `GET /api/v1/marketplace/items` - Get marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get a marketplace item

### User Projects
- `GET /api/v1/user/projects` - Get user's projects
- `POST /api/v1/user/projects` - Create a new project
- `GET /api/v1/user/projects/{project_id}` - Get a user project
- `PUT /api/v1/user/projects/{project_id}` - Update a project
- `DELETE /api/v1/user/projects/{project_id}` - Delete a project

### Favorites
- `GET /api/v1/favorites` - Get user's favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Chats
- `GET /api/v1/chats` - Get user's chats
- `POST /api/v1/chats` - Create a new chat
- `GET /api/v1/chats/{chat_id}` - Get a chat with messages
- `PATCH /api/v1/chats/{chat_id}` - Update a chat
- `DELETE /api/v1/chats/{chat_id}` - Delete a chat
- `POST /api/v1/chats/{chat_id}/messages` - Send a message

### Health
- `GET /api/v1/health` - Health check endpoint

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)