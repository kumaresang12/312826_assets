# Worklist Management API

API for managing user worklists, tasks, projects, clients, and related resources.

## Features

- **Worklist Management**: View and manage tasks assigned to users
- **Client Management**: CRUD operations for clients
- **Project Management**: Manage projects under clients with steps and tasks
- **Task Management**: Create, update, and track tasks
- **Dashboard**: Summary statistics and recent activity
- **Marketplace**: Browse AI starters, templates, and tools
- **Favorites**: Save and manage favorite items
- **Chat**: AI-powered chat conversations
- **Notifications**: User notifications with read status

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

### Using Docker

1. Build the image:
```bash
docker build -t worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-api
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Worklist
- `GET /api/v1/worklist/tasks` - Get user's worklist tasks
- `GET /api/v1/worklist/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/worklist/tasks/{task_id}` - Get specific worklist task
- `PATCH /api/v1/worklist/tasks/{task_id}/status` - Update task status
- `GET /api/v1/worklist/filters` - Get available filter options

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a client
- `GET /api/v1/clients/{client_id}` - Get client details
- `PUT /api/v1/clients/{client_id}` - Update a client
- `DELETE /api/v1/clients/{client_id}` - Delete a client

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Archive a project

### Steps
- `GET /api/v1/projects/{project_id}/steps` - Get project steps
- `POST /api/v1/projects/{project_id}/steps` - Create a step
- `GET /api/v1/steps/{step_id}` - Get step details
- `PUT /api/v1/steps/{step_id}` - Update a step
- `DELETE /api/v1/steps/{step_id}` - Delete a step

### Tasks
- `GET /api/v1/tasks` - List all tasks
- `POST /api/v1/tasks` - Create a task
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Chats
- `GET /api/v1/chats` - List user chats
- `POST /api/v1/chats` - Create a chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PUT /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive/unarchive chat

### User
- `GET /api/v1/users/me` - Get current user profile
- `PUT /api/v1/users/me` - Update profile

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

## Data Storage

This application uses an in-memory data store. Data persists only for the lifetime of the application process. Sample data is seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)