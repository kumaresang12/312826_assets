# Reinvention.AI Task Management API

REST APIs for task CRUD operations, assignment logic, and team member notifications with real-time update capabilities.

## Features

- **Client Management**: Create, read, update, delete clients
- **Project Management**: Manage projects with favorite and archive functionality
- **Task Management**: Full task lifecycle with assignment and completion tracking
- **User Management**: List and retrieve team members
- **Notifications**: Real-time notification system for task updates
- **AI Chat**: Integrated AI chat assistant for project support
- **Dashboard**: Aggregated statistics and recent activity
- **Marketplace**: Browse AI starters, templates, and prompts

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
docker build -t reinvention-task-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 reinvention-task-api
```

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get client by ID
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `PATCH /api/v1/projects/{project_id}/favorite` - Toggle favorite status
- `PATCH /api/v1/projects/{project_id}/archive` - Toggle archive status

### Tasks
- `GET /api/v1/tasks` - List all tasks (flat view)
- `GET /api/v1/tasks/grouped` - List tasks grouped by client/project
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update task
- `DELETE /api/v1/tasks/{task_id}` - Delete task
- `PATCH /api/v1/tasks/{task_id}/complete` - Mark task as completed
- `PATCH /api/v1/tasks/{task_id}/assign` - Assign task to user

### Users
- `GET /api/v1/users` - List all users
- `GET /api/v1/users/me` - Get current user
- `GET /api/v1/users/{user_id}` - Get user by ID

### Notifications
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/count` - Get unread count
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Toggle archive status
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | "" |

## Data Storage

This application uses an in-memory data store. Data is initialized with sample records on startup and persists for the lifetime of the process. Restarting the application will reset all data to the initial seed state.