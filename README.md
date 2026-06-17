# My Worklist API

API for managing user worklist tasks across projects and journeys.

## Features

- Task management with filtering, sorting, and pagination
- Grouped task view by client and project
- Project and journey management
- Dashboard with summary statistics
- Favorites functionality
- Marketplace catalog
- Chat system with message history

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

The API will be available at `http://localhost:8000`.

### Using Docker

1. Build the image:
```bash
docker build -t my-worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 my-worklist-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Tasks
- `GET /api/v1/tasks` - Get paginated list of tasks with filtering and sorting
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client and project
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - Get all clients

### Projects
- `GET /api/v1/projects` - Get all projects
- `GET /api/v1/projects/{project_id}` - Get project details with journeys and steps

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

### Favorites
- `GET /api/v1/favorites` - Get user favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove item from favorites

### Marketplace
- `GET /api/v1/marketplace/items` - Get marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item details

### Chats
- `GET /api/v1/chats` - Get user chats
- `POST /api/v1/chats` - Create new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with message history
- `PATCH /api/v1/chats/{chat_id}` - Update chat (title/archived status)
- `DELETE /api/v1/chats/{chat_id}` - Delete chat

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | `` |