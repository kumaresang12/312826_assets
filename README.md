# Enterprise Migration Management API

API for managing Java EE to Python microservices migration project.

## Features

- **Service Management**: Track migration services with priority, complexity, and progress
- **Milestone Tracking**: Monitor migration phases and deliverables
- **Deployment Management**: Handle deployments across development, staging, and production
- **Dashboard Statistics**: Get overview of migration progress and metrics

## Quick Start

### Using Docker (Recommended)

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

- **Interactive API Docs**: http://localhost:8000/docs
- **OpenAPI Schema**: http://localhost:8000/openapi.json
- **Health Check**: http://localhost:8000/api/v1/health

## Architecture

- **Backend**: FastAPI with Pydantic validation
- **Storage**: In-memory data store (development)
- **Authentication**: None (demo application)

### Project Structure

```
src/
├── main.py              # FastAPI application and configuration
├── schemas.py           # Pydantic models for request/response
├── routes/
│   └── api.py          # API route handlers
├── services/
│   └── core.py         # Business logic and data operations
├── database.py         # In-memory data store
└── models.py           # Data model definitions
```

## API Endpoints

### Services
- `GET /api/v1/services` - List services with filtering and pagination
- `POST /api/v1/services` - Create new service
- `GET /api/v1/services/{id}` - Get service details
- `PUT /api/v1/services/{id}` - Update service
- `DELETE /api/v1/services/{id}` - Delete service

### Milestones
- `GET /api/v1/milestones` - List milestones with filtering and pagination
- `POST /api/v1/milestones` - Create new milestone
- `GET /api/v1/milestones/{id}` - Get milestone details
- `PUT /api/v1/milestones/{id}` - Update milestone
- `DELETE /api/v1/milestones/{id}` - Delete milestone

### Deployments
- `GET /api/v1/deployments` - List deployments with filtering and pagination
- `POST /api/v1/deployments` - Create new deployment
- `GET /api/v1/deployments/{id}` - Get deployment details
- `PUT /api/v1/deployments/{id}` - Update deployment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics and metrics

## Data Models

### Service
Represents a Java EE service being migrated to Python:
- Priority levels: 1 (High), 2 (Medium), 3 (Low)
- Status: not_started, in_progress, testing, completed, failed
- Complexity score: 1-10 scale

### Milestone
Migration project milestones:
- Phases: infrastructure, pilot, core_migration, production
- Status: upcoming, in_progress, completed, overdue
- Automatic overdue detection based on target dates

### Deployment
Deployment activities for migrated services:
- Environments: development, staging, production  
- Types: canary, blue_green, rolling, direct
- Status: pending, deploying, success, failed, rolled_back

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | `""` |

## Development

### Adding New Features

1. Update schemas in `src/schemas.py`
2. Add business logic in `src/services/core.py`
3. Create API routes in `src/routes/api.py`
4. Update seed data in `core.seed_data()`

### Testing

```bash
# Run the application
python app.py

# Test the health endpoint
curl http://localhost:8000/api/v1/health

# View API documentation
open http://localhost:8000/docs
```

## Production Deployment

This application uses in-memory storage and is suitable for demonstration purposes. For production use, consider:

- Replace in-memory storage with a persistent database
- Add authentication and authorization
- Configure proper logging and monitoring
- Set up load balancing and redundancy
- Implement data backup and recovery

## License

This project is for demonstration purposes.