# Python Migration Management API

A FastAPI-based application for managing Java to Python module migration projects, including modules, pipelines, and migration tasks.

## Features

- **Module Management**: Track Java to Python migration modules with priorities, status, and completion tracking
- **Pipeline Management**: Manage data processing pipelines (batch, streaming, API) with cron scheduling
- **Task Management**: Handle migration tasks with assignees, types, and progress tracking
- **In-Memory Storage**: Uses in-memory dictionary storage for development and testing
- **Full CRUD Operations**: Complete Create, Read, Update, Delete operations for all entities
- **Search & Filtering**: Advanced filtering and search capabilities
- **Pagination**: Efficient pagination for large datasets

## API Endpoints

### Modules
- `GET /api/v1/modules` - List modules with filtering and pagination
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{id}` - Get module details
- `PUT /api/v1/modules/{id}` - Update module
- `DELETE /api/v1/modules/{id}` - Delete module

### Pipelines
- `GET /api/v1/pipelines` - List pipelines with filtering and pagination
- `POST /api/v1/pipelines` - Create a new pipeline
- `GET /api/v1/pipelines/{id}` - Get pipeline details
- `PUT /api/v1/pipelines/{id}` - Update pipeline
- `DELETE /api/v1/pipelines/{id}` - Delete pipeline

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task

### Health Check
- `GET /api/v1/health` - Service health status

## Quick Start

### Using Docker (Recommended)

```bash
# Build the Docker image
docker build -t python-migration-api .

# Run the container
docker run -p 8000:8000 python-migration-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the development server
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once the server is running, you can access:

- **Interactive API Docs**: http://localhost:8000/docs
- **ReDoc Documentation**: http://localhost:8000/redoc
- **OpenAPI Schema**: http://localhost:8000/openapi.json

## Environment Configuration

Copy `.env.example` to `.env` and configure as needed:

```bash
cp .env.example .env
```

Available environment variables:
- `APP_BASE_PATH`: Base path for the application (default: "")
- `DEBUG`: Enable debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: "info")

## Data Model

### Module
- Tracks Java to Python migration modules
- Fields: name, description, technologies, priority, status, completion percentage
- Statuses: pending, in_progress, completed, on_hold
- Priorities: high, medium, low

### Pipeline
- Manages data processing pipelines
- Fields: name, description, type, cron schedule, Java class, Python DAG
- Types: batch, streaming, api
- Statuses: active, inactive, migrated, deprecated

### Task
- Individual migration tasks within modules
- Fields: title, description, type, status, assignee, estimated/actual hours
- Types: analysis, coding, testing, documentation, deployment
- Statuses: todo, in_progress, review, completed, blocked

## Sample Data

The application includes sample data for demonstration:
- 5 migration modules with various technologies and statuses
- 4 data pipelines covering different types and schedules
- 7 migration tasks with different types and assignees

## Architecture

- **FastAPI**: Modern Python web framework with automatic OpenAPI generation
- **Pydantic**: Data validation using Python type annotations
- **In-Memory Storage**: Dictionary-based storage for development
- **Modular Structure**: Clean separation of routes, services, and schemas
- **CORS Enabled**: Cross-origin resource sharing for frontend integration

## Development

### Project Structure

```
src/
├── __init__.py
├── main.py              # FastAPI application and middleware
├── schemas.py           # Pydantic request/response models
├── routes/
│   ├── __init__.py
│   └── api.py          # API route handlers
└── services/
    ├── __init__.py
    └── core.py         # Business logic and data operations
```

### Adding New Features

1. Define Pydantic schemas in `schemas.py`
2. Add route handlers in `routes/api.py`
3. Implement business logic in `services/core.py`
4. Update the data model in `database.py` if needed

## Production Considerations

- Replace in-memory storage with a proper database (PostgreSQL, MongoDB, etc.)
- Add authentication and authorization
- Implement proper logging and monitoring
- Add rate limiting and security headers
- Use environment-specific configuration
- Set up proper CI/CD pipelines

## License

This project is licensed under the MIT License.