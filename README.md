# Worklist App API

Task Management Dashboard API for centralized worklist management across projects and clients.

## Features

- **Worklist Management**: View, filter, and manage tasks assigned to users
- **Project Management**: Create, update, and delete projects with hierarchical structure
- **Dashboard Statistics**: Aggregate statistics and recent activity tracking
- **Marketplace**: Browse templates, accelerators, tools, and frameworks
- **Favorites**: Save favorite projects and marketplace items
- **Chat Sessions**: Manage conversation threads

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
docker build -t worklist-app .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-app
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Worklist
- `GET /api/v1/worklist` - Get worklist tasks (hierarchical or flat view)
- `GET /api/v1/worklist/summary` - Get worklist summary statistics
- `GET /api/v1/worklist/export` - Export worklist as CSV or JSON

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List all clients

### Projects
- `GET /api/v1/projects` - List projects with pagination
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details with steps
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-tasks` - Get recent tasks

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get marketplace item details

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Chats
- `GET /api/v1/chats` - List recent chats
- `POST /api/v1/chats` - Create a new chat
- `DELETE /api/v1/chats/{chat_id}` - Delete a chat
- `GET /api/v1/chats/archive` - List archived chats
- `POST /api/v1/chats/{chat_id}/archive` - Archive a chat

### User
- `GET /api/v1/users/me` - Get current user profile

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for the application | (empty) |

## Data Storage

This application uses in-memory storage for demonstration purposes. Data persists for the lifetime of the process but is reset on restart. Sample data is automatically seeded on startup.

## Task Statuses

- `Review` - Task is under review
- `Input Required` - Task needs additional input
- `Approval` - Task is awaiting approval
- `Completed` - Task is completed

## Project Statuses

- `Active` - Project is actively being worked on
- `On Hold` - Project is temporarily paused
- `Completed` - Project is finished
- `Archived` - Project is archived

## Marketplace Categories

- `Template` - Pre-built templates
- `Accelerator` - Development accelerators
- `Tool` - Utility tools
- `Framework` - Complete frameworks