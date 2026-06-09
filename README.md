# Worklist Platform API

API for managing worklist tasks, projects, clients, and marketplace items.

## Features

- **Tasks Management**: List, view, update status, group by client/project, and export to CSV
- **Clients**: CRUD operations for client management
- **Projects**: CRUD operations with archiving support
- **Marketplace**: Browse templates, accelerators, tools, and integrations
- **Favorites**: Save favorite projects and marketplace items
- **Dashboard**: View statistics and recent activity

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

### Docker

```bash
# Build image
docker build -t worklist-platform-api .

# Run container
docker run -p 8000:8000 worklist-platform-api
```

## API Documentation

Once running, access the interactive API documentation at:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering, sorting, and pagination
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PATCH /api/v1/tasks/{task_id}` - Update task status
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client and project
- `GET /api/v1/tasks/export` - Export tasks to CSV

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{client_id}` - Get client by ID
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project
- `POST /api/v1/projects/{project_id}/archive` - Archive project

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get marketplace item details

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity feed

### Filter Options
- `GET /api/v1/filter-options` - Get filter dropdown options

## Data Storage

This API uses in-memory storage. Data is seeded with sample data on startup and persists for the lifetime of the process. Restarting the server will reset all data to the initial seed state.

## Technology Stack

- **Framework**: FastAPI
- **Server**: Uvicorn
- **Validation**: Pydantic v2
- **Python**: 3.11+