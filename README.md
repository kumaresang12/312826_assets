# Worklist Application API

API for managing tasks assigned to users across all projects and clients.

## Features

- **Worklist Management**: View tasks in hierarchical (by client/project) or flat table format
- **Task Management**: View task details and mark tasks as completed
- **Filtering & Search**: Filter by client, project, status; search across names
- **Dashboard**: View task statistics and recent activity
- **Marketplace**: Browse templates, accelerators, tools, and integrations
- **Favorites**: Save frequently accessed items
- **Chats**: Create and manage project-related chat sessions
- **Archives**: View archived projects and chats

## Setup

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

Or with uvicorn directly:
```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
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

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Worklist
- `GET /api/v1/worklist` - Get hierarchical worklist
- `GET /api/v1/worklist/flat` - Get flat worklist view

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}/complete` - Mark task as completed

### Clients & Projects
- `GET /api/v1/clients` - List clients
- `GET /api/v1/projects` - List projects (for filters)
- `GET /api/v1/projects/list` - List projects with details
- `GET /api/v1/projects/{project_id}` - Get project details

### User
- `GET /api/v1/users/me` - Get current user profile

### Dashboard
- `GET /api/v1/dashboard` - Get dashboard statistics

### Marketplace
- `GET /api/v1/marketplace` - Browse marketplace items

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites/{item_id}` - Add to favorites
- `DELETE /api/v1/favorites/{item_id}` - Remove from favorites

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create new chat

### Archives
- `GET /api/v1/archives` - List archived items

## Query Parameters

Most list endpoints support:
- `search` - Text search
- `page` - Page number (default: 1)
- `page_size` - Items per page (default varies by endpoint)
- `sort_by` - Sort field
- `order` - Sort order (asc/desc)

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (default: empty)

## API Documentation

When running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`