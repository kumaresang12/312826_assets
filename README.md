# AI Reinvention Platform Worklist API

API for the AI Reinvention Platform Worklist feature providing task management, navigation, and collaboration capabilities.

## Features

- **User Profile**: Get current user information
- **Worklist**: View and filter tasks assigned to the current user
- **Projects**: Browse, create, and manage projects
- **Chats**: Create and manage chat conversations
- **Clients**: Browse client information
- **Dashboard**: View aggregated statistics
- **Marketplace**: Browse AI starters, templates, and tools
- **Favorites**: Manage favorite items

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
docker build -t ai-worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 ai-worklist-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### User
- `GET /api/v1/users/me` - Get current user profile

### Worklist
- `GET /api/v1/worklist` - Get tasks assigned to current user

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task by ID

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project by ID

### Chats
- `GET /api/v1/chats` - List user's chats
- `POST /api/v1/chats` - Create a new chat
- `GET /api/v1/chats/{chat_id}` - Get chat by ID
- `PATCH /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive/unarchive chat

### Clients
- `GET /api/v1/clients` - List all clients

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item by ID

### Favorites
- `GET /api/v1/favorites` - List user's favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

## Query Parameters

### Worklist Filtering
- `search` - Search by client name, project name, or step name
- `status` - Filter by status (pending, in_progress, completed, blocked)
- `project_id` - Filter by project
- `client_id` - Filter by client
- `sort_by` - Sort field (created_at, updated_at, title, status, step_name)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Projects Filtering
- `search` - Search by name
- `status` - Filter by status (active, completed, archived, on_hold)

### Marketplace Filtering
- `search` - Search by name or description
- `category` - Filter by category (ai_starter, template, tool, accelerator)

## Data Storage

This API uses an in-memory data store. Data is seeded on startup with sample records and persists for the lifetime of the process. Data is lost when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/app`)