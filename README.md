# AIRE Worklist API

API for AIRE Worklist - AI application worklist feature for internal team collaboration and task tracking.

## Features

- **Worklist Management**: View, filter, and export tasks assigned to you
- **Task Tracking**: Complete tasks and track progress across projects
- **Client Management**: Create, update, and manage clients
- **Project Management**: Full CRUD operations with favorites and recent access tracking
- **Chat/AI Assistant**: Chat sessions with AI-powered responses
- **Dashboard**: Statistics and activity feed
- **Marketplace**: Browse and install AI applications and tools

## Quick Start

### Local Development

1. Create and activate a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

Build and run with Docker:

```bash
docker build -t aire-worklist-api .
docker run -p 8000:8000 aire-worklist-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Worklist
- `GET /api/v1/worklist` - Get user's task worklist with filtering
- `GET /api/v1/worklist/export` - Export worklist as CSV or JSON

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `POST /api/v1/tasks/{task_id}/complete` - Mark task as completed

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{client_id}` - Get client
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/recent` - Get recent projects
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `POST /api/v1/projects/{project_id}/favorite` - Toggle favorite
- `POST /api/v1/projects/{project_id}/access` - Record access

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/recent` - Get recent chats
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PUT /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/archive` - Toggle archive status
- `POST /api/v1/chats/{chat_id}/messages` - Send message

### User Profile
- `GET /api/v1/user/profile` - Get user profile
- `PUT /api/v1/user/profile` - Update user profile

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get item details
- `POST /api/v1/marketplace/{item_id}/install` - Install item

### Favorites
- `GET /api/v1/favorites` - Get favorite projects

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This application uses in-memory storage for demonstration purposes. All data is reset when the application restarts. Sample data is automatically seeded on startup.

## License

MIT