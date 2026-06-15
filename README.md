# Worklist Platform API

API for managing worklist tasks, projects, clients, and user favorites across the platform.

## Quick Start

### Local Development

1. Create a virtual environment:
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

### Using Docker

1. Build the image:
```bash
docker build -t worklist-platform-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-platform-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Tasks
- `GET /api/v1/tasks` - List worklist tasks with filtering and pagination
- `GET /api/v1/tasks/{id}` - Get task by ID
- `PATCH /api/v1/tasks/{id}` - Update task status
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client and project
- `GET /api/v1/tasks/filter-options` - Get available filter options

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{id}` - Get client by ID
- `PUT /api/v1/clients/{id}` - Update client
- `DELETE /api/v1/clients/{id}` - Delete client

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{id}` - Get project by ID
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{id}` - Get marketplace item by ID

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{id}` - Remove from favorites

### Chats
- `GET /api/v1/chats` - List user chats
- `POST /api/v1/chats` - Create a new chat
- `GET /api/v1/chats/{id}` - Get chat by ID
- `PATCH /api/v1/chats/{id}` - Update chat
- `DELETE /api/v1/chats/{id}` - Delete chat
- `POST /api/v1/chats/{id}/messages` - Send a message

### User
- `GET /api/v1/user/profile` - Get current user profile

### Notifications
- `GET /api/v1/notifications` - Get user notifications
- `PATCH /api/v1/notifications/{id}/read` - Mark notification as read
- `PATCH /api/v1/notifications/read-all` - Mark all notifications as read

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/app`)

## Data Storage

This application uses an in-memory store for data persistence. Data is seeded on startup with sample data for demonstration purposes. All data is lost when the application restarts.