# TaskFlow AI API

API for TaskFlow AI Worklist and Project Management

## Features

- **Worklist Management**: View and manage tasks assigned to users with hierarchical grouping
- **Project Management**: Create, update, and archive projects with steps and tasks
- **Client Management**: Manage client organizations
- **Chat System**: AI-assisted chat sessions for project collaboration
- **Marketplace**: Browse and install templates, tools, and accelerators
- **Dashboard**: View statistics and recent activity
- **Favorites & Archives**: Organize frequently used items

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
docker build -t taskflow-ai-api .

# Run the container
docker run -p 8000:8000 taskflow-ai-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Worklist
- `GET /api/v1/worklist` - Get user worklist (hierarchical or flat view)
- `GET /api/v1/worklist/export` - Export worklist to CSV

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}/status` - Update task status

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{client_id}` - Get client details
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `PATCH /api/v1/projects/{project_id}/archive` - Archive project

### Users
- `GET /api/v1/users/me` - Get current user
- `GET /api/v1/users` - List users

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details
- `POST /api/v1/marketplace/items/{item_id}/install` - Install item

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Archives
- `GET /api/v1/archives` - List archived items
- `PATCH /api/v1/archives/{archive_id}/restore` - Restore archived item

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)

## Data Storage

This application uses in-memory storage for demonstration purposes. Data persists only for the lifetime of the process.

## Sample Data

The application seeds sample data on startup including:
- 4 Users (John Smith, Sarah Johnson, Mike Wilson, Emily Chen)
- 4 Clients (Acme Corporation, TechStart Inc, Global Finance Ltd, Healthcare Plus)
- 4 Projects with steps and tasks
- 5 Marketplace items
- Sample chats and activities