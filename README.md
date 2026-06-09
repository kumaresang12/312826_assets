# Worklist Platform API

API for managing worklist tasks, projects, clients, and marketplace items.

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
docker build -t worklist-platform .

# Run the container
docker run -p 8000:8000 worklist-platform
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## Endpoints

### Health
- `GET /api/v1/health` - Health check

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering, sorting, pagination
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/tasks/filter-options` - Get available filter options
- `GET /api/v1/tasks/{task_id}` - Get a single task
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create a client
- `GET /api/v1/clients/{client_id}` - Get a client
- `PUT /api/v1/clients/{client_id}` - Update a client
- `DELETE /api/v1/clients/{client_id}` - Delete a client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create a project
- `GET /api/v1/projects/{project_id}` - Get a project
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project
- `POST /api/v1/projects/{project_id}/favorite` - Toggle favorite
- `POST /api/v1/projects/{project_id}/archive` - Archive project

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get an item
- `POST /api/v1/marketplace/{item_id}/favorite` - Toggle favorite

### Favorites
- `GET /api/v1/favorites` - Get all favorites

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Chats
- `GET /api/v1/chats` - List chat sessions
- `POST /api/v1/chats` - Create a chat session
- `GET /api/v1/chats/{chat_id}` - Get a chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete a chat
- `POST /api/v1/chats/{chat_id}/archive` - Archive a chat
- `POST /api/v1/chats/{chat_id}/messages` - Send a message

## Data Storage

This application uses in-memory storage. All data is lost when the server restarts. Sample data is automatically seeded on startup.

## Project Structure

```
├── src/
│   ├── __init__.py
│   ├── database.py      # In-memory store
│   ├── models.py        # Entity keys
│   ├── schemas.py       # Pydantic models
│   ├── main.py          # FastAPI application
│   ├── routes/
│   │   ├── __init__.py
│   │   └── api.py       # API routes
│   └── services/
│       ├── __init__.py
│       └── core.py      # Business logic
├── app.py               # Entry point
├── requirements.txt
├── Dockerfile
└── README.md