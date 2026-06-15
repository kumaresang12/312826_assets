# Task Management & Worklist API

REST APIs for task CRUD operations, assignment logic, team member notifications, and project management.

## Features

- **Client Management**: Create, read, update, delete clients
- **Project Management**: Manage projects with favorite and archive functionality
- **Step Management**: Organize project workflow with ordered steps
- **Task Management**: Full task lifecycle with assignment and completion tracking
- **User Management**: Team member management
- **Notifications**: Task assignment and completion notifications
- **Chat**: AI-powered chat functionality
- **Dashboard**: Statistics and metrics overview
- **Marketplace**: Browse AI starters, templates, and tools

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
docker build -t task-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 task-management-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{id}` - Get client
- `PUT /api/v1/clients/{id}` - Update client
- `DELETE /api/v1/clients/{id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{id}` - Get project
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project
- `PATCH /api/v1/projects/{id}/favorite` - Toggle favorite
- `PATCH /api/v1/projects/{id}/archive` - Toggle archive

### Steps
- `GET /api/v1/steps` - List steps
- `POST /api/v1/steps` - Create step
- `GET /api/v1/steps/{id}` - Get step
- `PUT /api/v1/steps/{id}` - Update step
- `DELETE /api/v1/steps/{id}` - Delete step

### Tasks
- `GET /api/v1/tasks` - List tasks (worklist)
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/tasks/export` - Export tasks to CSV/JSON
- `POST /api/v1/tasks` - Create task
- `GET /api/v1/tasks/{id}` - Get task
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task
- `PATCH /api/v1/tasks/{id}/complete` - Mark complete
- `PATCH /api/v1/tasks/{id}/assign` - Assign task

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/me` - Get current user
- `GET /api/v1/users/{id}` - Get user
- `PUT /api/v1/users/{id}` - Update user

### Notifications
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/count` - Get unread count
- `PATCH /api/v1/notifications/{id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{id}` - Get chat with messages
- `DELETE /api/v1/chats/{id}` - Delete chat
- `PATCH /api/v1/chats/{id}/archive` - Toggle archive
- `POST /api/v1/chats/{id}/messages` - Send message

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics

### Marketplace
- `GET /api/v1/marketplace/items` - List items
- `GET /api/v1/marketplace/items/{id}` - Get item

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## Data Storage

This application uses an in-memory store for data persistence. Data will be reset when the application restarts. Sample data is automatically seeded on startup.