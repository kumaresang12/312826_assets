# Worklist API

API for managing user worklist tasks across projects and journeys.

## Features

- **Worklist Management**: View, filter, sort, and manage tasks assigned to users
- **Client Management**: CRUD operations for clients
- **Project Management**: CRUD operations for projects with journey tracking
- **Dashboard**: Summary statistics and recent tasks
- **Favorites**: Save frequently accessed items
- **Marketplace**: Browse AI starters, templates, and accelerators

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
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

```bash
docker build -t worklist-api .
docker run -p 8000:8000 worklist-api
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Worklist
- `GET /api/v1/worklist/tasks` - List tasks with filtering and pagination
- `GET /api/v1/worklist/tasks/grouped` - List tasks grouped by client/project
- `GET /api/v1/worklist/tasks/{task_id}` - Get single task
- `PATCH /api/v1/worklist/tasks/{task_id}/status` - Update task status
- `GET /api/v1/worklist/filters` - Get available filter options

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{client_id}` - Get client
- `PUT /api/v1/clients/{client_id}` - Update client
- `DELETE /api/v1/clients/{client_id}` - Delete client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project with journeys
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Dashboard
- `GET /api/v1/dashboard/summary` - Get summary statistics
- `GET /api/v1/dashboard/recent-tasks` - Get recent tasks

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item details

## Data Storage

This application uses in-memory storage. Data is seeded on startup and persists for the lifetime of the process. Restarting the application will reset all data to the initial seed state.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## License

MIT