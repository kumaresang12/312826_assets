# AI Marketplace API

API for AI Agent Marketplace - Marketplace Home functionality

## Overview

This is a FastAPI-based REST API that provides endpoints for an AI Agent Marketplace platform. It includes features for:

- **Agents**: Browse, search, create, and manage AI agents
- **Categories**: Organize agents into categories
- **Projects**: Manage user projects
- **Chats**: Chat sessions with AI agents
- **Favorites**: Save favorite agents
- **Notifications**: User notifications
- **Worklist**: Task management
- **Connectors**: Data source integrations
- **Marketplace**: Homepage, search, and featured content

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
- API Base URL: http://localhost:8000/api/v1
- Health Check: http://localhost:8000/api/v1/health
- Interactive Docs: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### Docker

1. Build the image:
```bash
docker build -t ai-marketplace-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 ai-marketplace-api
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Agents
- `GET /api/v1/agents` - List agents with filtering and pagination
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
- `GET /api/v1/chats` - List chat sessions
- `POST /api/v1/chats` - Start a new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete a chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive/unarchive chat
- `POST /api/v1/chats/{chat_id}/messages` - Send a message

### Favorites
- `GET /api/v1/favorites` - List favorite agents
- `POST /api/v1/favorites` - Add to favorites
- `DELETE /api/v1/favorites/{agent_id}` - Remove from favorites

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `PATCH /api/v1/notifications/read-all` - Mark all as read

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Worklist
- `GET /api/v1/worklist` - List worklist items
- `POST /api/v1/worklist` - Create worklist item
- `GET /api/v1/worklist/{item_id}` - Get worklist item
- `PUT /api/v1/worklist/{item_id}` - Update worklist item
- `DELETE /api/v1/worklist/{item_id}` - Delete worklist item

### Connectors
- `GET /api/v1/connectors` - List connectors
- `GET /api/v1/connectors/{connector_id}` - Get connector details

### File Uploads
- `POST /api/v1/file-uploads` - Upload a file

### Marketplace
- `GET /api/v1/marketplace/featured-agents` - Get featured agents
- `GET /api/v1/marketplace/search` - Search marketplace
- `GET /api/v1/marketplace/suggestions` - Get search suggestions
- `GET /api/v1/marketplace/quick-actions` - Get quick actions
- `GET /api/v1/marketplace/home` - Get marketplace home data
- `GET /api/v1/marketplace/categories/featured` - Get featured categories
- `GET /api/v1/marketplace/promotional-content` - Get promotional content

### Recent/Archived Chats
- `GET /api/v1/recent-chats` - Get recent chats
- `GET /api/v1/archived-chats` - Get archived chats

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (default: empty)

## Data Storage

This API uses an in-memory data store. Data is seeded on startup with sample records and will reset when the application restarts.

## License

MIT