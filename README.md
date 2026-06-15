# Reinvention.AI Worklist API

REST API for the Worklist feature with task management, projects, marketplace, and chat functionality.

## Features

- **Task Management**: Create, update, delete, and track tasks with priorities, due dates, and assignments
- **Client & Project Management**: Organize work by clients and projects with hierarchical steps
- **Marketplace**: Browse AI starters, templates, tools, and integrations
- **Chat**: AI-powered chat functionality with multiple agent types
- **Favorites**: Save frequently used items for quick access
- **Dashboard**: Overview statistics and recent activity

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

3. Access the API at `http://localhost:8000/api/v1`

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

Once running, access the interactive API docs at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get task by ID
- `PUT /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Soft delete a task
- `PATCH /api/v1/tasks/{id}/complete` - Mark task as completed
- `GET /api/v1/tasks/{id}/assignment-history` - Get assignment history
- `GET /api/v1/tasks/export` - Export tasks to CSV or JSON

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create a client
- `GET /api/v1/clients/{id}` - Get client by ID
- `PUT /api/v1/clients/{id}` - Update a client
- `DELETE /api/v1/clients/{id}` - Delete a client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create a project
- `GET /api/v1/projects/{id}` - Get project with steps
- `PUT /api/v1/projects/{id}` - Update a project
- `DELETE /api/v1/projects/{id}` - Delete a project
- `PATCH /api/v1/projects/{id}/archive` - Archive a project

### Steps
- `GET /api/v1/steps` - List steps
- `POST /api/v1/steps` - Create a step
- `GET /api/v1/steps/{id}` - Get step by ID
- `PUT /api/v1/steps/{id}` - Update a step
- `DELETE /api/v1/steps/{id}` - Delete a step

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{id}` - Get item details

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add to favorites
- `DELETE /api/v1/favorites/{id}` - Remove from favorites

### Chats
- `GET /api/v1/chats` - List user chats
- `POST /api/v1/chats` - Create a chat
- `GET /api/v1/chats/{id}` - Get chat with messages
- `PUT /api/v1/chats/{id}` - Update a chat
- `DELETE /api/v1/chats/{id}` - Delete a chat
- `PATCH /api/v1/chats/{id}/archive` - Archive a chat
- `POST /api/v1/chats/{id}/messages` - Send a message

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Users
- `GET /api/v1/users/me` - Get current user
- `GET /api/v1/users` - List users for assignment

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## Data Storage

This API uses in-memory storage. Data persists only for the lifetime of the process. Sample data is automatically seeded on startup.