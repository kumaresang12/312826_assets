# Service Migration Management API

API for managing Java to Django REST Framework service migrations, authentication validation, and production readiness tracking.

## Features

- **Service Management**: Track services through migration pipeline (pending → in_progress → completed/failed)
- **Validation Testing**: Run authentication, security, performance, and API compatibility tests
- **Migration Checklist**: Production readiness checklist with categories (monitoring, security, deployment, documentation, rollback)
- **Progress Tracking**: Automatic progress calculation based on completed checklist items

## Quick Start

### Using Docker

1. Build and run:
```bash
docker build -t service-migration-api .
docker run -p 8000:8000 service-migration-api
```

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive API docs**: http://localhost:8000/docs
- **ReDoc documentation**: http://localhost:8000/redoc
- **Health check**: http://localhost:8000/api/v1/health

## API Endpoints

### Services
- `GET /api/v1/services` - List services with filtering and pagination
- `POST /api/v1/services` - Create new service
- `GET /api/v1/services/{id}` - Get service details
- `PUT /api/v1/services/{id}` - Update service
- `DELETE /api/v1/services/{id}` - Delete service (cascades to tests and checklist items)

### Validation Tests
- `GET /api/v1/validation-tests` - List validation tests
- `POST /api/v1/validation-tests` - Create validation test
- `GET /api/v1/validation-tests/{id}` - Get test details
- `PUT /api/v1/validation-tests/{id}` - Update test
- `DELETE /api/v1/validation-tests/{id}` - Delete test
- `POST /api/v1/validation-tests/{id}/execute` - Execute test

### Migration Checklist
- `GET /api/v1/migration-checklist` - List checklist items
- `POST /api/v1/migration-checklist` - Create checklist item
- `PUT /api/v1/migration-checklist/{id}` - Update checklist item

## Data Models

### Service
- Tracks migration from Java frameworks (Spring Boot, etc.) to Django REST Framework
- Status: pending → in_progress → completed/failed
- Complexity levels: low, medium, high
- Auto-calculated progress percentage based on completed checklist items

### Validation Test
- Test types: authentication, authorization, api_compatibility, regression, security, performance
- Executable tests with results tracking and execution time
- Linked to specific services

### Checklist Item
- Categories: monitoring, security, deployment, documentation, rollback
- Priority levels: low, medium, high
- Status tracking with completion timestamps

## Sample Data

The application includes sample data for demonstration:
- User Management Service (medium complexity)
- Payment Processing Service (high complexity)
- Notification Service (low complexity)

Each service has associated validation tests and checklist items showing typical migration scenarios.

## Architecture

- **FastAPI** backend with automatic OpenAPI documentation
- **In-memory storage** using Python dictionaries (no database required)
- **Pydantic** for request/response validation
- **Docker** ready for containerized deployment

## Environment Variables

- `APP_BASE_PATH`: Optional base path for API routes (default: empty)
- `ENV`: Environment name (default: development)