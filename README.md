# Worklist Task Management API

REST APIs for task CRUD operations, assignment logic, and team member notifications with real-time update capabilities.

## Features

- **Client Management**: Create, read, update, delete clients with project/task counts
- **Project Management**: Manage projects with favorite/archive functionality
- **Step Management**: Define workflow steps within projects
- **Task Management**: Full task lifecycle with assignment and completion tracking
- **User Management**: View users and current user profile
- **Notifications**: Task assignment and completion notifications
- **Chat**: AI-powered chat sessions with message history
- **Dashboard**: Statistics and recent activity overview
- **Marketplace**: Browse AI tools, templates, and integrations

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
docker build -t worklist-api .

# Run the container
docker run -p 8000:8000 worklist-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Clients
- `GET /api/v1/clients` - List clients (with search, pagination)
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{id}` - Get client by ID
- `PUT /api/v1/clients/{id}` - Update client
- `DELETE /api/v1/clients/{id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects (with filters)
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{id}` - Get project by ID
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project
- `PATCH /api/v1/projects/{id}/favorite` - Toggle favorite
- `PATCH /api/v1/projects/{id}/archive` - Toggle archive

### Steps
- `GET /api/v1/steps` - List steps (filter by project)
- `POST /api/v1/steps` - Create step
- `GET /api/v1/steps/{id}` - Get step by ID
- `PUT /api/v1/steps/{id}` - Update step
- `DELETE /api/v1/steps/{id}` - Delete step

### Tasks
- `GET /api/v1/tasks` - List tasks (flat view with filters)
- `GET /api/v1/tasks/grouped` - List tasks grouped by client/project
- `POST /api/v1/tasks` - Create task
- `GET /api/v1/tasks/{id}` - Get task by ID
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task
- `PATCH /api/v1/tasks/{id}/complete` - Mark task completed
- `PATCH /api/v1/tasks/{id}/assign` - Assign task to user

### Users
- `GET /api/v1/users` - List users
- `GET /api/v1/users/me` - Get current user
- `GET /api/v1/users/{id}` - Get user by ID

### Notifications
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/count` - Get unread count
- `PATCH /api/v1/notifications/{id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Chats
- `GET /api/v1/chats` - List chat sessions
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{id}` - Get chat with messages
- `DELETE /api/v1/chats/{id}` - Delete chat
- `PATCH /api/v1/chats/{id}/archive` - Toggle archive
- `POST /api/v1/chats/{id}/messages` - Send message

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{id}` - Get item by ID

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | `` (empty) |

## Data Storage

This application uses an in-memory store for data persistence. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Sample Data

The application is pre-seeded with:
- 4 users (including Matthew Hogger as the current user)
- 3 clients
- 4 projects
- 7 workflow steps
- 8 tasks
- 5 marketplace items
- 1 sample notification