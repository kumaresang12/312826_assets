# Worklist Management API

API for managing tasks, projects, clients, and worklist functionality.

## Features

- **Clients**: Manage client organizations
- **Projects**: Track projects for each client
- **Steps**: Organize project workflow steps
- **Tasks**: Track individual work items with status management
- **Users**: User management for task assignment
- **Chats**: AI-powered chat sessions
- **Favorites**: Bookmark important items
- **Marketplace**: Browse AI agents, templates, and tools
- **Dashboard**: View aggregated statistics
- **Notifications**: Track system events and updates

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

Once running, access:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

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

### Steps
- `GET /api/v1/steps` - List steps
- `POST /api/v1/steps` - Create step
- `GET /api/v1/steps/{id}` - Get step
- `PUT /api/v1/steps/{id}` - Update step
- `DELETE /api/v1/steps/{id}` - Delete step

### Tasks
- `GET /api/v1/tasks` - List tasks (worklist)
- `GET /api/v1/tasks/grouped` - Get grouped tasks
- `POST /api/v1/tasks` - Create task
- `GET /api/v1/tasks/{id}` - Get task
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task
- `POST /api/v1/tasks/{id}/complete` - Complete task
- `POST /api/v1/tasks/bulk/complete` - Bulk complete tasks

### Users
- `GET /api/v1/users` - List users
- `GET /api/v1/users/me` - Get current user

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/archived` - List archived chats
- `GET /api/v1/chats/{id}` - Get chat with messages
- `DELETE /api/v1/chats/{id}` - Delete chat
- `POST /api/v1/chats/{id}/archive` - Archive chat
- `POST /api/v1/chats/{id}/messages` - Send message

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{id}` - Remove favorite

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{id}` - Get marketplace item

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{id}/read` - Mark as read
- `POST /api/v1/notifications/read-all` - Mark all as read

## Data Storage

This application uses an in-memory store for data persistence. Data is seeded on startup with sample records. Data is not persisted between restarts.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes