# Worklist Management API

API for managing tasks, projects, clients, and worklist functionality.

## Features

- **Clients**: Create, read, update, delete clients
- **Projects**: Manage projects with client associations
- **Steps**: Organize project workflow into steps
- **Tasks**: Full task management with status tracking, priorities, and assignments
- **Users**: User management and authentication simulation
- **Chats**: AI-powered chat conversations
- **Marketplace**: Browse AI agents, templates, and accelerators
- **Favorites**: Save favorite items for quick access
- **Dashboard**: View statistics and recent activity
- **Notifications**: Track important updates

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

### Docker

1. Build the image:
```bash
docker build -t worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a client
- `GET /api/v1/clients/{id}` - Get client by ID
- `PUT /api/v1/clients/{id}` - Update client
- `DELETE /api/v1/clients/{id}` - Delete client

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a project
- `GET /api/v1/projects/{id}` - Get project by ID
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project
- `PATCH /api/v1/projects/{id}/archive` - Archive project

### Steps
- `GET /api/v1/steps` - List all steps
- `POST /api/v1/steps` - Create a step
- `GET /api/v1/steps/{id}` - Get step by ID
- `PUT /api/v1/steps/{id}` - Update step
- `DELETE /api/v1/steps/{id}` - Delete step

### Tasks
- `GET /api/v1/tasks` - List tasks (flat view)
- `GET /api/v1/tasks/grouped` - List tasks (grouped by client/project)
- `GET /api/v1/tasks/export` - Export tasks to CSV/JSON
- `POST /api/v1/tasks` - Create a task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task
- `PATCH /api/v1/tasks/{id}/complete` - Mark task as completed
- `PATCH /api/v1/tasks/{id}/status` - Update task status
- `PATCH /api/v1/tasks/bulk/status` - Bulk update task status

### Users
- `GET /api/v1/users` - List all users
- `GET /api/v1/users/me` - Get current user
- `GET /api/v1/users/{id}` - Get user by ID

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create a chat
- `GET /api/v1/chats/{id}` - Get chat with messages
- `DELETE /api/v1/chats/{id}` - Delete chat
- `PATCH /api/v1/chats/{id}/archive` - Archive chat
- `POST /api/v1/chats/{id}/messages` - Send message

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{id}` - Get item details

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{id}` - Remove favorite

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Filter Options
- `GET /api/v1/filters/options` - Get filter dropdown options

## Data Storage

This application uses an in-memory data store. All data is seeded on startup with sample data and will be reset when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/app`)