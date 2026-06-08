# Reinvention.AI Worklist API

API for managing worklist tasks, projects, marketplace items, and user favorites.

## Features

- **Task Management**: View, filter, sort, and update worklist tasks
- **Client Management**: CRUD operations for clients
- **Project Management**: CRUD operations for projects with client associations
- **Marketplace**: Browse AI agents, tools, templates, and integrations
- **Favorites**: Save favorite projects and marketplace items
- **Dashboard**: View statistics and recent activity
- **Chat**: AI-powered chat functionality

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
docker build -t reinvention-worklist .
```

2. Run the container:
```bash
docker run -p 8000:8000 reinvention-worklist
```

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `GET /api/v1/tasks/grouped` - List tasks grouped by client and project
- `GET /api/v1/tasks/filters` - Get available filter options
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get client by ID
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get marketplace item by ID

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity feed

### Chats
- `GET /api/v1/chats` - List recent chats
- `POST /api/v1/chats` - Start a new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat

## Data Storage

This application uses in-memory storage for simplicity. Data is seeded on startup with sample records and will reset when the application restarts.

## License

Proprietary - Reinvention.AI