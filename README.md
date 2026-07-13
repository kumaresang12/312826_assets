# CI/CD Pipeline Management API

A FastAPI-based REST API for managing CI/CD pipelines, workflow executions, and blue-green deployments.

## Features

- **Pipeline Management**: Create, update, and manage CI/CD pipelines
- **Execution Tracking**: Monitor workflow executions with real-time status
- **Deployment Management**: Handle blue-green deployments with rollback capabilities
- **RESTful API**: Full OpenAPI 3.0 specification with interactive docs
- **In-Memory Storage**: Fast development setup with no external dependencies

## Quick Start

### Using Docker

```bash
# Build the Docker image
docker build -t cicd-pipeline-api .

# Run the container
docker run -p 8000:8000 cicd-pipeline-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at:
- **API**: http://localhost:8000/api/v1
- **Interactive Docs**: http://localhost:8000/docs
- **OpenAPI Spec**: http://localhost:8000/openapi.json

## API Endpoints

### Pipelines
- `GET /api/v1/pipelines` - List all pipelines with filtering and pagination
- `POST /api/v1/pipelines` - Create a new pipeline
- `GET /api/v1/pipelines/{id}` - Get pipeline details
- `PUT /api/v1/pipelines/{id}` - Update pipeline
- `DELETE /api/v1/pipelines/{id}` - Delete pipeline

### Executions
- `GET /api/v1/executions` - List workflow executions
- `POST /api/v1/executions` - Trigger new execution
- `GET /api/v1/executions/{id}` - Get execution details
- `POST /api/v1/executions/{id}/cancel` - Cancel running execution

### Deployments
- `GET /api/v1/deployments` - List deployments
- `GET /api/v1/deployments/{id}` - Get deployment details
- `POST /api/v1/deployments/{id}/rollback` - Rollback deployment

### Health Check
- `GET /api/v1/health` - Service health status

## Data Models

### Pipeline
- Manages CI/CD pipeline configurations
- Supports active/inactive/draft statuses
- Tracks execution count and last execution time
- Auto-deploy capability for successful builds

### Execution
- Tracks individual workflow runs
- Supports push, tag, and manual triggers
- Real-time status updates (pending → running → success/failed/cancelled)
- Build logs and execution duration tracking

### Deployment
- Blue-green deployment management
- Version and image tag tracking
- Health check URL monitoring
- Rollback capability to previous versions

## Configuration

### Environment Variables

- `APP_BASE_PATH`: Base path for reverse proxy deployments (optional)
- `ENVIRONMENT`: Application environment (development/production)

### Sample Data

The application includes sample data for testing:
- 3 sample pipelines (web app, API service, mobile app)
- 2 sample executions (one completed, one running)
- 2 sample deployments (blue and green environments)

## Development

The application uses an in-memory data store for development convenience. All data is reset when the application restarts.

### Project Structure

```
src/
├── main.py          # FastAPI application setup
├── database.py      # In-memory store management
├── models.py        # Data model definitions
├── schemas.py       # Pydantic request/response models
├── routes/
│   └── api.py       # API route handlers
└── services/
    └── core.py      # Business logic and data operations
```

### Adding Features

1. Update schemas in `src/schemas.py`
2. Add business logic in `src/services/core.py`
3. Create API routes in `src/routes/api.py`
4. Update sample data in the `seed_data()` function

## License

MIT License - see LICENSE file for details.