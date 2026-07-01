# Laravel Migration Manager API

API for managing C++ to Laravel migration projects, tracking entities, endpoints, and test comparisons.

## Features

- **Project Management**: Create and track migration projects with status and progress tracking
- **Entity Mapping**: Map C++ classes to Laravel models with code snippets
- **Test Comparisons**: Compare outputs between legacy and new implementations
- **Dashboard Statistics**: Get overview of migration progress across all projects

## Quick Start

### Using Docker

```bash
# Build the image
docker build -t laravel-migration-manager .

# Run the container
docker run -p 8000:8000 laravel-migration-manager
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Projects
- `GET /api/v1/projects` - List all migration projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Entities
- `GET /api/v1/entities` - List all entity mappings
- `POST /api/v1/entities` - Create a new entity mapping
- `GET /api/v1/entities/{entity_id}` - Get entity details
- `PUT /api/v1/entities/{entity_id}` - Update an entity
- `DELETE /api/v1/entities/{entity_id}` - Delete an entity

### Test Comparisons
- `GET /api/v1/test-comparisons` - List all test comparisons
- `POST /api/v1/test-comparisons` - Create a new test comparison
- `GET /api/v1/test-comparisons/{comparison_id}` - Get test comparison details
- `PUT /api/v1/test-comparisons/{comparison_id}` - Update a test comparison
- `DELETE /api/v1/test-comparisons/{comparison_id}` - Delete a test comparison
- `POST /api/v1/test-comparisons/{comparison_id}/run` - Execute a test comparison

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Once the application is running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path for the application (for reverse proxy setups) | (empty) |

## Data Storage

This application uses an in-memory store for data persistence. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Project Structure

```
├── src/
│   ├── __init__.py
│   ├── main.py              # FastAPI application entry point
│   ├── database.py          # In-memory store configuration
│   ├── models.py            # Collection keys
│   ├── schemas.py           # Pydantic request/response schemas
│   ├── routes/
│   │   ├── __init__.py
│   │   └── api.py           # API route handlers
│   └── services/
│       ├── __init__.py
│       └── core.py          # Business logic
├── app.py                   # Uvicorn entry point
├── requirements.txt         # Python dependencies
├── Dockerfile               # Production Docker image
└── README.md                # This file