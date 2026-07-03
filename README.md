# Worklist App API

A centralized task management dashboard API for managing tasks across clients and projects.

## Features

- **User Management**: Get current user and user profiles
- **Client Management**: CRUD operations for clients with project and task counts
- **Project Management**: CRUD operations for projects with favorite toggling and recent projects
- **Step Management**: CRUD operations for project steps with ordering
- **Task Management**: CRUD operations for tasks with status updates and filtering
- **Worklist**: Hierarchical view of tasks grouped by Client > Project > Step
- **Dashboard**: Statistics and charts for task overview
- **Marketplace**: Browse templates, accelerators, tools, and integrations
- **Chat**: Chat conversations with project context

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

Or using uvicorn directly:
```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

3. Access the API:
- API Documentation: http://localhost:8000/docs
- Health Check: http://localhost:8000/api/v1/health

### Docker

1. Build the image:
```bash
docker build -t worklist-app .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-app
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Users
- `GET /api/v1/users/me` - Get current user
- `GET /api/v1/users/{user_id}` - Get user by ID

### Clients
- `GET /api/v1/clients` - List clients (with search and pagination)
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{client_id}` - Get client
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects (with filters)
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/recent` - Get recent projects
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `PATCH /api/v1/projects/{project_id}/favorite` - Toggle favorite

### Steps
- `GET /api/v1/steps` - List steps
- `POST /api/v1/steps` - Create step
- `GET /api/v1/steps/{step_id}` - Get step
- `PUT /api/v1/steps/{step_id}` - Update step
- `DELETE /api/v1/steps/{step_id}` - Delete step

### Tasks
- `GET /api/v1/tasks` - List tasks (with multi-value filters)
- `POST /api/v1/tasks` - Create task
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update task
- `DELETE /api/v1/tasks/{task_id}` - Delete task
- `PATCH /api/v1/tasks/{task_id}/status` - Update task status

### Worklist
- `GET /api/v1/worklist` - Get hierarchical worklist
- `GET /api/v1/worklist/summary` - Get worklist summary

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/tasks-by-status` - Get tasks grouped by status
- `GET /api/v1/dashboard/tasks-by-client` - Get tasks grouped by client

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/recent` - Get recent chats
- `GET /api/v1/chats/archived` - Get archived chats
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive chat

### Filter Options
- `GET /api/v1/filter-options` - Get available filter options

## Data Storage

This application uses an in-memory data store. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)