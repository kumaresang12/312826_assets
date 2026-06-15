# Worklist Management API

API for managing worklist tasks, projects, clients, and user assignments.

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

4. Access the API at `http://localhost:8000`

### Using Docker

1. Build the image:
   ```bash
   docker build -t worklist-api .
   ```

2. Run the container:
   ```bash
   docker run -p 8000:8000 worklist-api
   ```

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Worklist
- `GET /api/v1/worklist` - Get worklist tasks
- `GET /api/v1/worklist/grouped` - Get tasks grouped by client
- `GET /api/v1/worklist/{task_id}` - Get task details
- `PATCH /api/v1/worklist/{task_id}/complete` - Toggle task completion

### Tasks
- `GET /api/v1/tasks` - List tasks
- `POST /api/v1/tasks` - Create task
- `GET /api/v1/tasks/{task_id}` - Get task
- `PUT /api/v1/tasks/{task_id}` - Update task
- `DELETE /api/v1/tasks/{task_id}` - Delete task
- `POST /api/v1/tasks/assign` - Bulk assign tasks
- `GET /api/v1/tasks/{task_id}/assignments` - Get task assignments
- `POST /api/v1/tasks/{task_id}/assignments` - Assign task
- `DELETE /api/v1/tasks/{task_id}/assignments/{user_id}` - Unassign task

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Clients
- `GET /api/v1/clients` - List clients
- `GET /api/v1/clients/{client_id}` - Get client

### Users
- `GET /api/v1/users/team` - Get team members
- `GET /api/v1/users/me` - Get current user

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get marketplace item

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `PATCH /api/v1/chats/{chat_id}/archive` - Toggle archive status

### Filters
- `GET /api/v1/filters/options` - Get filter options

## Data Storage

This application uses an in-memory data store. Data is pre-seeded on startup with sample clients, users, projects, and tasks. Data is not persisted between restarts.