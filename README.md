# Worklist Management API

API for managing worklist tasks, clients, projects, and user assignments across the platform.

## Features

- **Worklist Management**: View and manage tasks assigned to you across all projects
- **Client & Project Management**: Create and manage clients and projects
- **Task Management**: Create, assign, and track tasks with priorities and due dates
- **Dashboard**: Get aggregated statistics and recent activity
- **Marketplace**: Browse and favorite AI starters, templates, and tools
- **Chat**: AI-powered chat for project assistance

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Run the application:

```bash
python app.py
```

Or using uvicorn directly:

```bash
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

### Using Docker

Build and run with Docker:

```bash
docker build -t worklist-api .
docker run -p 8000:8000 worklist-api
```

## API Documentation

Once the server is running, access the interactive API documentation at:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Worklist Tasks
- `GET /api/v1/worklist/tasks` - Get worklist tasks (flat view)
- `GET /api/v1/worklist/tasks/grouped` - Get worklist tasks grouped by client
- `GET /api/v1/worklist/tasks/{task_id}` - Get worklist task details
- `PATCH /api/v1/worklist/tasks/{task_id}/status` - Update task completion status
- `GET /api/v1/worklist/filters` - Get available filter options

### Clients
- `GET /api/v1/clients` - List all clients
- `GET /api/v1/clients/{client_id}` - Get client details

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Tasks
- `GET /api/v1/tasks` - List all tasks
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update task
- `DELETE /api/v1/tasks/{task_id}` - Delete task
- `POST /api/v1/tasks/assign` - Bulk assign tasks
- `POST /api/v1/tasks/{task_id}/assign` - Assign task to user

### Users
- `GET /api/v1/users/me` - Get current user profile
- `GET /api/v1/users/team` - Get team members

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item details

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Chats
- `GET /api/v1/chats` - List user chats
- `POST /api/v1/chats` - Create new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PUT /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive/unarchive chat

## Data Storage

This application uses an in-memory data store that persists for the lifetime of the process. Data is seeded on startup with sample records for testing.

## Environment Variables

- `APP_BASE_PATH` - Optional base path for all routes (e.g., `/app`)

## License

MIT