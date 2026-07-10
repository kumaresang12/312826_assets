# Worklist Application API

Task management platform for professional services environments enabling users to view, track, filter, and manage tasks across clients, projects, and workflow steps.

## Features

- Hierarchical and flat worklist views
- Task status management with activity logging
- Client and project management
- User preferences and favorites
- Dashboard with summary statistics
- Marketplace for templates and tools
- Chat functionality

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

### Using Docker

1. Build the image:
```bash
docker build -t worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-api
```

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Worklist
- `GET /api/v1/worklist` - Get hierarchical worklist
- `GET /api/v1/worklist/flat` - Get flat worklist view
- `GET /api/v1/worklist/export` - Export worklist (CSV/JSON)

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}/status` - Update task status

### Clients
- `GET /api/v1/clients` - List clients
- `GET /api/v1/clients/{client_id}` - Get client details

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Steps
- `GET /api/v1/steps` - List steps

### User
- `GET /api/v1/user/profile` - Get user profile
- `GET /api/v1/user/preferences` - Get preferences
- `PATCH /api/v1/user/preferences` - Update preferences

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Dashboard
- `GET /api/v1/dashboard/summary` - Dashboard summary
- `GET /api/v1/dashboard/recent-activity` - Recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive/unarchive chat

### Filters
- `GET /api/v1/filter-options` - Get filter options

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes