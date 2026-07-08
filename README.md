# Laravel to Spring Boot Migration API

RESTful API for managing code migration projects from Laravel to Spring Boot framework.

## Features

- **Project Management**: Create and track migration projects with status, priority, and completion tracking
- **Task Management**: Break down projects into granular migration tasks (controllers, models, middleware, etc.)
- **Developer Management**: Manage team members with skill tracking and availability
- **Business Logic**: Automatic completion percentage calculation, priority escalation, and status validation

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t migration-api .
docker run -p 8000:8000 migration-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- **Interactive API docs**: `http://localhost:8000/docs`
- **ReDoc documentation**: `http://localhost:8000/redoc`
- **Health check**: `http://localhost:8000/api/v1/health`

## Core Entities

### Projects
Migration projects with tracking for Laravel version, target Spring Boot version, database type, and completion status.

**Statuses**: `planning` → `in_progress` → `testing` → `completed` (with `on_hold` available)

### Tasks
Individual migration tasks within projects, categorized by type:
- Controller migration
- Model migration  
- Middleware migration
- Validation migration
- Test migration
- Configuration
- Optimization

**Statuses**: `pending` → `in_progress` → `completed` (with `blocked` state)

### Developers
Team members with skill tracking and availability management.

**Skills**: Laravel, Spring Boot, MySQL, JPA, REST API, JUnit

## Key Features

### Business Rules
- **Priority Escalation**: Critical tasks automatically elevate project priority to "high"
- **Completion Tracking**: Project completion percentage calculated from completed tasks
- **Hours Validation**: Actual hours cannot exceed 150% of estimated hours
- **Status Transitions**: Enforced valid state changes for projects and tasks
- **Availability Management**: Developers marked unavailable when assigned to projects

### Data Validation
- Unique email addresses for developers
- Future-only project deadlines
- Valid status transitions
- Required skills for developers
- Project existence validation for tasks

## Sample Data

The application includes realistic seed data:
- 4 sample developers with different skill sets
- 4 migration projects in various stages
- 7 associated tasks demonstrating different migration types

## Environment Variables

Copy `.env.example` to `.env` and customize:

```bash
APP_BASE_PATH=""          # Base path for deployment (e.g., "/api")
DEBUG=true                # Enable debug mode
ENVIRONMENT=development   # Environment name
```

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **In-Memory Storage**: Dictionary-based storage for development and testing
- **Pydantic**: Request/response validation and serialization
- **Business Logic**: Comprehensive domain rules and validations

## Development

The codebase follows a clean architecture pattern:
- `src/routes/`: API endpoint definitions
- `src/services/`: Business logic and data operations
- `src/schemas/`: Pydantic models for validation
- `src/database.py`: In-memory storage management

## Production Notes

This implementation uses in-memory storage suitable for development and testing. For production deployment, consider:
- Database integration (PostgreSQL, MySQL)
- Authentication and authorization
- Rate limiting and caching
- Monitoring and logging
- Container orchestration