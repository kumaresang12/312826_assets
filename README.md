# Worklist Management API

API for managing worklist tasks, projects, clients, and related entities for the Reinvention.AI platform.

## Quick Start

### Local Development

1. Create and activate a virtual environment:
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

The API will be available at `http://localhost:8000`.

### Docker

Build and run with Docker:

```bash
docker build -t worklist-api .
docker run -p 8000:8000 worklist-api
```

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Key Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Tasks
- `GET /api/v1/tasks` - List all tasks with filtering and pagination
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client and project
- `GET /api/v1/tasks/{task_id}` - Get a single task
- `PATCH /api/v1/tasks/{task_id}` - Update task status
- `GET /api/v1/tasks/filter-options` - Get available filter options

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get a single client
- `PUT /api/v1/clients/{client_id}` - Update a client
- `DELETE /api/v1/clients/{client_id}` - Delete a client

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get a single project
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get a marketplace item
- `POST /api/v1/marketplace/items/{item_id}/favorite` - Toggle favorite

### Favorites
- `GET /api/v1/favorites` - List all favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove a favorite

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create a new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PATCH /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/messages` - Send a message

### User
- `GET /api/v1/user/profile` - Get current user profile

## Environment Variables

- `APP_BASE_PATH` - Optional base path for the application (default: empty)

## Data Storage

This application uses an in-memory data store. All data is lost when the application restarts. Sample data is automatically seeded on startup.