# Worklist API

API for managing user worklist tasks across projects and journeys.

## Features

- **Worklist Management**: View, filter, sort, and manage tasks across projects
- **Client Management**: CRUD operations for clients
- **Project Management**: CRUD operations for projects with client associations
- **Dashboard**: Statistics and recent activity tracking
- **Marketplace**: Browse and favorite marketplace items
- **Chat**: AI chat sessions linked to projects
- **Favorites**: Save favorite items across the platform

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

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Worklist Tasks
- `GET /api/v1/worklist/tasks` - List tasks (flat view)
- `GET /api/v1/worklist/tasks/grouped` - List tasks (grouped view)
- `GET /api/v1/worklist/tasks/{task_id}` - Get task details
- `PATCH /api/v1/worklist/tasks/{task_id}` - Update task status
- `GET /api/v1/worklist/filters` - Get available filters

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

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details
- `POST /api/v1/marketplace/items/{item_id}/favorite` - Favorite item
- `DELETE /api/v1/marketplace/items/{item_id}/favorite` - Unfavorite item

### Favorites
- `GET /api/v1/favorites` - List user favorites

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PATCH /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/archive` - Archive chat

### Users
- `GET /api/v1/users/me` - Get current user profile

## Data Storage

This application uses an in-memory store for data persistence. Data is seeded on startup with sample records including:
- 3 clients (Acme Corporation, Global Finance Ltd, Healthcare Partners)
- 4 projects across different clients
- 5 worklist tasks in various states
- 4 marketplace items
- 2 chat sessions with messages

Note: Data is reset when the application restarts.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |