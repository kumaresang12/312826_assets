# Worklist Platform API

API for managing worklist tasks, projects, clients, marketplace items, and favorites.

## Features

- **Tasks**: Manage worklist tasks with search, filter, sort, and export capabilities
- **Clients**: CRUD operations for client management
- **Projects**: Project management with favorite and archive functionality
- **Marketplace**: Catalog of solutions, tools, and services
- **Favorites**: Aggregated view of favorite projects and marketplace items
- **Dashboard**: Statistics and recent activity feed
- **Archives**: View archived projects and completed tasks

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t worklist-platform .

# Run the container
docker run -p 8000:8000 worklist-platform
```

## API Documentation

Once running, access the interactive API documentation:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Tasks
- `GET /api/v1/tasks` - List tasks with pagination and filters
- `GET /api/v1/tasks/grouped` - List tasks grouped by client and project
- `GET /api/v1/tasks/export` - Export tasks to CSV or JSON
- `GET /api/v1/tasks/{id}` - Get task by ID
- `PATCH /api/v1/tasks/{id}/status` - Update task status

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{id}` - Get client by ID
- `PUT /api/v1/clients/{id}` - Update client
- `DELETE /api/v1/clients/{id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{id}` - Get project by ID
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project
- `PATCH /api/v1/projects/{id}/favorite` - Toggle favorite status
- `PATCH /api/v1/projects/{id}/archive` - Toggle archive status

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/categories` - List categories
- `POST /api/v1/marketplace` - Create marketplace item
- `GET /api/v1/marketplace/{id}` - Get item by ID
- `PUT /api/v1/marketplace/{id}` - Update item
- `DELETE /api/v1/marketplace/{id}` - Delete item
- `PATCH /api/v1/marketplace/{id}/favorite` - Toggle favorite

### Favorites
- `GET /api/v1/favorites` - List all favorites

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Archives
- `GET /api/v1/archives` - List archived items

## Data Storage

This application uses in-memory storage. Data persists for the lifetime of the process and is reset on restart. Sample data is automatically seeded on startup.