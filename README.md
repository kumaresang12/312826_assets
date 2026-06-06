# Reinvention.AI Worklist API

API for managing worklist tasks, projects, clients, and related platform features.

## Features

- **Tasks Management**: View, filter, and update tasks assigned to users
- **Projects**: Create, update, and manage projects with favorites support
- **Clients**: Browse and view client information
- **Dashboard**: Summary statistics and recent activity feed
- **Marketplace**: Browse AI starters, templates, tools, and accelerators
- **Chats**: Create and manage chat sessions
- **Favorites**: Track favorite projects and marketplace items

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
docker build -t worklist-api .

# Run the container
docker run -p 8000:8000 worklist-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/tasks/filters` - Get available filter options
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List clients
- `GET /api/v1/clients/{client_id}` - Get client details

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `POST /api/v1/projects/{project_id}/favorite` - Add to favorites
- `DELETE /api/v1/projects/{project_id}/favorite` - Remove from favorites

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

### Favorites
- `GET /api/v1/favorites` - List all favorites

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat details
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/archive` - Archive chat

### User
- `GET /api/v1/user/profile` - Get user profile

## Data Storage

This application uses in-memory storage. Data is seeded on startup with sample records and will be reset when the server restarts.