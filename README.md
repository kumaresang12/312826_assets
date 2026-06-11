# Reinvention.AI Platform API

API for managing worklist tasks, projects, clients, marketplace items, favorites, and dashboard analytics across the Reinvention.AI platform.

## Features

- **Tasks Management**: Track and manage worklist tasks with filtering, sorting, and grouping
- **Clients**: CRUD operations for client management
- **Projects**: Project lifecycle management with client associations
- **Marketplace**: Browse AI starters, templates, tools, and integrations
- **Favorites**: Save and manage favorite items
- **Dashboard**: Analytics and recent activity tracking
- **Chats**: Chat session management with project linking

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

4. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t reinvention-ai-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 reinvention-ai-platform
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `GET /api/v1/tasks/filters` - Get filter options
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{client_id}` - Get client
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get marketplace item

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat
- `PUT /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive/unarchive chat

### User
- `GET /api/v1/user/profile` - Get current user profile

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## Data Storage

This application uses an in-memory data store. Data is seeded on startup with sample records and will be reset when the application restarts.