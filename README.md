# Worklist API

API for managing user worklist tasks across projects and journeys.

## Features

- Task management with filtering, sorting, and pagination
- Grouped task views by client and project
- Dashboard with summary statistics and recent activity
- Marketplace for AI starters, templates, and tools
- User projects management
- Favorites system
- Chat sessions with message history
- User profile management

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
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client and project
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients & Projects
- `GET /api/v1/clients` - List clients with task counts
- `GET /api/v1/projects` - List projects with task counts

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity feed

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item details

### User Projects
- `GET /api/v1/user-projects` - List user projects
- `POST /api/v1/user-projects` - Create new project
- `GET /api/v1/user-projects/{project_id}` - Get project details
- `PUT /api/v1/user-projects/{project_id}` - Update project
- `DELETE /api/v1/user-projects/{project_id}` - Delete (archive) project

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Chats
- `GET /api/v1/chats` - List chat sessions
- `POST /api/v1/chats` - Create new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PATCH /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat

### User
- `GET /api/v1/user/profile` - Get current user profile

### Health
- `GET /api/v1/health` - Health check endpoint

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This application uses an in-memory data store. All data is reset when the application restarts. Sample data is automatically seeded on startup.