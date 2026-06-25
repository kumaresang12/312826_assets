# AI Marketplace API

API for AI agent marketplace - Marketplace Home functionality

## Features

- **Agents**: Browse, search, and manage AI agents
- **Categories**: Organize agents by category
- **Projects**: Create and manage projects
- **Chats**: Chat conversations with AI agents
- **Favorites**: Save favorite agents
- **Notifications**: User notifications
- **Connectors**: Integration connectors
- **Worklist**: Task management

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
docker build -t ai-marketplace-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 ai-marketplace-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Agents
- `GET /api/v1/agents` - List agents with search and filtering
- `POST /api/v1/agents` - Create a new agent
- `GET /api/v1/agents/{agent_id}` - Get agent details
- `PUT /api/v1/agents/{agent_id}` - Update an agent
- `DELETE /api/v1/agents/{agent_id}` - Delete an agent

### Categories
- `GET /api/v1/categories` - List all categories
- `POST /api/v1/categories` - Create a category
- `GET /api/v1/categories/{category_id}` - Get category details
- `PUT /api/v1/categories/{category_id}` - Update a category
- `DELETE /api/v1/categories/{category_id}` - Delete a category

### Users
- `GET /api/v1/users/me` - Get current user profile
- `PUT /api/v1/users/me` - Update current user profile

### Projects
- `GET /api/v1/projects` - List user projects
- `POST /api/v1/projects` - Create a project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Chats
- `GET /api/v1/chats` - List chat conversations
- `POST /api/v1/chats` - Create a new chat
- `GET /api/v1/chats/{chat_id}` - Get chat details
- `DELETE /api/v1/chats/{chat_id}` - Delete a chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive/unarchive a chat
- `POST /api/v1/chats/{chat_id}/messages` - Send a message

### Favorites
- `GET /api/v1/favorites` - List favorite agents
- `POST /api/v1/favorites` - Add to favorites
- `DELETE /api/v1/favorites/{agent_id}` - Remove from favorites

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Connectors
- `GET /api/v1/connectors` - List connectors
- `GET /api/v1/connectors/{connector_id}` - Get connector details

### Worklist
- `GET /api/v1/worklist` - List worklist items
- `POST /api/v1/worklist` - Create worklist item
- `GET /api/v1/worklist/{item_id}` - Get worklist item
- `PUT /api/v1/worklist/{item_id}` - Update worklist item
- `DELETE /api/v1/worklist/{item_id}` - Delete worklist item

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Files
- `POST /api/v1/files/upload` - Upload a file

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)