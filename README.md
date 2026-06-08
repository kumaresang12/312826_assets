# Worklist Platform API

API for managing worklist tasks, projects, marketplace items, and user favorites across the platform.

## Features

- **Tasks Management**: List, view, and complete worklist tasks with filtering and grouping
- **Projects**: Create, update, archive, and delete projects
- **Clients**: View and search clients
- **Marketplace**: Browse AI starters, templates, tools, and integrations
- **Favorites**: Save and manage favorite items
- **Chats**: AI-powered chat sessions with message history
- **Dashboard**: View statistics and recent activity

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
docker build -t worklist-platform-api .

# Run the container
docker run -p 8000:8000 worklist-platform-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Tasks
- `GET /api/v1/tasks` - List tasks (flat view)
- `GET /api/v1/tasks/grouped` - List tasks grouped by client/project
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}/complete` - Toggle task completion

### Clients
- `GET /api/v1/clients` - List clients

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `PATCH /api/v1/projects/{project_id}/archive` - Archive/unarchive project

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get marketplace item details

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive/unarchive chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Filters
- `GET /api/v1/filter-options` - Get filter options for worklist

## Data Storage

This application uses in-memory storage. All data is seeded on startup and will be reset when the server restarts.