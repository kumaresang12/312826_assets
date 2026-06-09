# Worklist Platform API

API for managing worklist tasks, projects, marketplace items, and favorites.

## Features

- **Tasks Management**: List, view, and update task status with filtering, sorting, and pagination
- **Grouped Tasks**: View tasks organized by client and project hierarchy
- **Projects**: Full CRUD operations for projects with client associations
- **Clients**: List clients for filter dropdowns
- **Marketplace**: Browse AI starters and solutions
- **Favorites**: Save and manage favorite projects and marketplace items
- **Dashboard**: Aggregated statistics and recent activity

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
docker build -t worklist-platform-api .

# Run the container
docker run -p 8000:8000 worklist-platform-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client and project
- `GET /api/v1/tasks/{task_id}` - Get single task
- `PATCH /api/v1/tasks/{task_id}/status` - Update task status

### Clients
- `GET /api/v1/clients` - List all clients

### Projects
- `GET /api/v1/projects` - List projects with filtering and pagination
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get single project
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get single marketplace item

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Filter Options
- `GET /api/v1/filter-options` - Get available filter options for worklist

## Data Storage

This application uses in-memory storage. Data is seeded on startup with sample records and persists for the lifetime of the process. Restarting the server will reset all data to the initial seed state.

## Technology Stack

- **Framework**: FastAPI
- **Server**: Uvicorn
- **Validation**: Pydantic v2
- **Python**: 3.11+