# Enterprise Migration Management API

API for managing microservices migration phases, services, and deployment tracking.

## Features

- **Migration Phases**: Plan and track migration phases with progress monitoring
- **Services Management**: Manage microservices with type classification and migration status
- **Deployment Tracking**: Track deployments across environments with rollout management
- **Real-time Progress**: Automatic calculation of migration progress and service counts
- **Search & Filter**: Advanced filtering and search capabilities across all entities

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t enterprise-migration-api .
docker run -p 8000:8000 enterprise-migration-api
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

- **OpenAPI Spec**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## API Endpoints

### Migration Phases
- `GET /api/v1/migration-phases` - List migration phases with filtering and pagination
- `POST /api/v1/migration-phases` - Create new migration phase
- `GET /api/v1/migration-phases/{id}` - Get migration phase details
- `PUT /api/v1/migration-phases/{id}` - Update migration phase
- `DELETE /api/v1/migration-phases/{id}` - Delete migration phase

### Services
- `GET /api/v1/services` - List services with filtering, search, and pagination
- `POST /api/v1/services` - Create new service
- `GET /api/v1/services/{id}` - Get service details
- `PUT /api/v1/services/{id}` - Update service
- `DELETE /api/v1/services/{id}` - Delete service

### Deployments
- `GET /api/v1/deployments` - List deployments with filtering and pagination
- `POST /api/v1/deployments` - Create new deployment
- `GET /api/v1/deployments/{id}` - Get deployment details
- `PUT /api/v1/deployments/{id}` - Update deployment
- `DELETE /api/v1/deployments/{id}` - Delete deployment

### Health Check
- `GET /api/v1/health` - Service health status

## Data Models

### Migration Phase
- Tracks migration phases with start/end dates and status
- Automatically calculates progress percentage and service count
- Validates that end_date >= start_date

### Service
- Represents microservices in the migration
- Categorized by type (stateless, stateful, data_access)
- Tracks migration status and effort estimates
- Links to migration phase and deployments

### Deployment
- Tracks service deployments across environments
- Supports partial rollouts with percentage control
- Auto-updates timestamps based on status changes
- Links to parent service

## Business Rules

1. **Date Validation**: Migration phase end_date must be >= start_date
2. **Referential Integrity**: Services must reference valid migration phases
3. **Cascade Deletion**: Deleting a service removes all its deployments
4. **Protected Deletion**: Cannot delete migration phases with associated services
5. **Unique Names**: Service names must be unique within the same migration phase
6. **Auto-Timestamps**: Deployment start/completion times auto-update based on status

## Sample Data

The application comes with realistic sample data including:
- 3 migration phases covering different aspects of modernization
- 4 services across different types and migration statuses
- 5 deployments showing various environments and statuses

## Configuration

Environment variables can be set via `.env` file:

- `APP_BASE_PATH`: Base path prefix for the API (default: empty)
- `DEBUG`: Enable debug mode (default: false)

## Architecture

- **FastAPI**: Modern Python web framework
- **Pydantic**: Data validation and serialization
- **In-Memory Storage**: Simple dict-based storage for development
- **Docker Ready**: Production-ready container configuration

The application uses an in-memory storage system suitable for development and testing. For production use, consider integrating with a persistent database.