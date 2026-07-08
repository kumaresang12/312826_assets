# Migration Tracker API

A FastAPI-based REST API for tracking Angular to React migration projects, components, and tasks.

## Features

- **Project Management**: Track migration projects with status, progress, and metadata
- **Component Tracking**: Monitor individual Angular components through migration stages
- **Task Management**: Organize migration work with assignments and due dates
- **Progress Calculation**: Automatic progress percentage based on component completion
- **Filtering & Sorting**: Flexible querying for all entities

## Quick Start

### Using Docker (Recommended)

```bash
# Build and run the container
docker build -t migration-tracker-api .
docker run -p 8000:8000 migration-tracker-api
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

- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **OpenAPI JSON**: `http://localhost:8000/openapi.json`

## API Endpoints

### Projects
- `GET /api/v1/projects` - List all projects with filtering
- `POST /api/v1/projects` - Create new project
- `GET /api/v1/projects/{id}` - Get project details
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Delete project

### Components
- `GET /api/v1/components` - List components with filtering
- `POST /api/v1/components` - Create new component
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update component
- `DELETE /api/v1/components/{id}` - Delete component

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering
- `POST /api/v1/tasks` - Create new task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task

## Data Model

### Project Status Flow
`planning` → `in_progress` → `testing` → `completed` | `on_hold`

### Component Status Flow  
`pending` → `in_progress` → `migrated` → `tested` → `deployed`

### Task Status Flow
`todo` → `in_progress` → `review` → `completed`

## Sample Data

The API comes pre-loaded with sample migration projects including:
- E-commerce Platform Migration (RetailCorp)
- Admin Dashboard Upgrade (TechStart Inc)  
- Mobile App Portal (MobileTech)

## Configuration

Environment variables can be set in a `.env` file:

```bash
# Optional base path for deployment under subpath
APP_BASE_PATH=/migration-tracker

# Development settings
DEBUG=false
```

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based storage for development/demo
- **Docker**: Containerized deployment ready

## Development

The application uses an in-memory storage system suitable for development and demonstration. For production use, consider integrating with a proper database system.

Key directories:
- `src/routes/` - API endpoint definitions
- `src/services/` - Business logic and data operations
- `src/schemas/` - Request/response data models
- `src/database.py` - In-memory storage management