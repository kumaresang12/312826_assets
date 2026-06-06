# Worklist API

API for managing user worklist tasks across projects and journeys.

## Features

- Task management with filtering, sorting, and pagination
- Project CRUD operations
- Grouped task views by client and project
- Dashboard statistics
- Favorites management
- In-memory data storage (no database required)

## Quick Start

### Using Python

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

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

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `GET /api/v1/tasks/{id}` - Get task by ID
- `PATCH /api/v1/tasks/{id}` - Update task status
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client and project
- `GET /api/v1/filter-options` - Get available filter options

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create new project
- `GET /api/v1/projects/{id}` - Get project by ID
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{id}` - Remove favorite

## Sample Data

The application automatically seeds sample data on startup including:
- 4 projects across 3 clients
- 5 tasks with various statuses and types
- 2 favorited projects
- Supporting data (steps, journeys, users)

## Architecture

- **FastAPI** - Modern Python web framework
- **Pydantic v2** - Data validation and serialization
- **In-memory storage** - No database required, data persists during runtime
- **Uvicorn** - ASGI server

## Development

The application uses an in-memory dictionary for data storage. All data is lost when the application restarts. This is suitable for development, testing, and demonstration purposes.

For production use, consider implementing persistent storage (database, file system, etc.).

## Project Structure

```
.
├── src/
│   ├── __init__.py
│   ├── database.py       # In-memory store
│   ├── models.py         # Entity collection keys
│   ├── schemas.py        # Pydantic models
│   ├── main.py           # FastAPI application
│   ├── routes/
│   │   ├── __init__.py
│   │   └── api.py        # API route handlers
│   └── services/
│       ├── __init__.py
│       └── core.py       # Business logic
├── app.py                # Application entry point
├── requirements.txt      # Python dependencies
├── Dockerfile           # Container image
└── README.md            # This file
```

## License

MIT