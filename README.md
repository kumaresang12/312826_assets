# Worklist Management API

API for managing tasks assigned to users across projects, including worklist views, task completion, filtering, and navigation features.

## Features

- **Worklist Management**: View and manage tasks assigned to users across all projects
- **Task Management**: Create, update, delete, and assign tasks
- **Project Management**: Create and manage projects with team members
- **Client Management**: Organize projects under clients
- **Chat System**: AI-powered chat for assistance
- **Marketplace**: Browse templates, integrations, and tools
- **Favorites**: Save and manage favorite items
- **Dashboard**: Overview of tasks and activity

## Quick Start

### Using Python directly

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

### Using Docker

```bash
# Build the image
docker build -t worklist-api .

# Run the container
docker run -p 8000:8000 worklist-api
```

## API Documentation

Once running, access the API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Worklist
- `GET /api/v1/worklist` - Get user's worklist
- `GET /api/v1/worklist/grouped` - Get worklist grouped by client
- `GET /api/v1/worklist/tasks/{task_id}` - Get worklist task details
- `PATCH /api/v1/worklist/tasks/{task_id}/complete` - Toggle task completion
- `GET /api/v1/worklist/filters` - Get filter options

### Tasks
- `GET /api/v1/tasks` - List tasks
- `POST /api/v1/tasks` - Create task
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update task
- `DELETE /api/v1/tasks/{task_id}` - Delete task
- `POST /api/v1/tasks/assign` - Bulk assign tasks
- `GET /api/v1/tasks/{task_id}/assignments` - Get task assignments
- `PUT /api/v1/tasks/{task_id}/assignments` - Update task assignments

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Clients
- `GET /api/v1/clients` - List clients
- `GET /api/v1/clients/{client_id}` - Get client details

### Users
- `GET /api/v1/users/me` - Get current user
- `GET /api/v1/users/team` - Get team members

### Dashboard
- `GET /api/v1/dashboard` - Get dashboard data

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get marketplace item details

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/recent` - Get recent chats
- `GET /api/v1/chats/{chat_id}` - Get chat details
- `PATCH /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/messages` - Send chat message

### Sidebar
- `GET /api/v1/sidebar` - Get sidebar data

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional, defaults to empty)

## Sample Data

The application seeds sample data on startup including:
- 3 users (John Doe, Jane Smith, Bob Wilson)
- 3 clients (Acme Corporation, TechStart Inc, Global Finance Ltd)
- 3 projects with steps and tasks
- 3 marketplace items
- Sample chats and favorites

The default authenticated user is John Doe (user ID: 00000000-0000-0000-0000-000000000001).