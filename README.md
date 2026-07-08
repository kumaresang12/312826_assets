# Migration Validation API

API for managing Java-to-Go migration validation, parallel runs, and defect tracking.

## Features

- **Service Management**: Track migration services with status, team assignment, and repository links
- **Parallel Run Monitoring**: Schedule and monitor parallel execution of Java vs Go services
- **Defect Tracking**: Log and track migration-related defects with priority and assignment
- **Filtering & Pagination**: Query APIs with flexible filtering options

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t migration-validation-api .
docker run -p 8000:8000 migration-validation-api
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

- **OpenAPI Docs**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
- **Health Check**: `http://localhost:8000/api/v1/health`

## API Endpoints

### Services
- `GET /api/v1/services` - List all services with filtering
- `POST /api/v1/services` - Create a new service
- `GET /api/v1/services/{id}` - Get service details
- `PUT /api/v1/services/{id}` - Update service
- `DELETE /api/v1/services/{id}` - Delete service

### Parallel Runs
- `GET /api/v1/parallel-runs` - List parallel runs with filtering
- `POST /api/v1/parallel-runs` - Create a new parallel run
- `GET /api/v1/parallel-runs/{id}` - Get parallel run details
- `PUT /api/v1/parallel-runs/{id}` - Update parallel run

### Defects
- `GET /api/v1/defects` - List defects with filtering
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect details
- `PUT /api/v1/defects/{id}` - Update defect

## Data Models

### Service
- Status: planning → in_progress → parallel_run → validated/failed
- Tracks test coverage and performance improvements
- Links to Java and Go repositories

### Parallel Run
- Executes in staging, production, or load_test environments
- Configurable data volume and duration
- Tracks data consistency scores

### Defect
- Priority levels: P0 (critical) to P3 (low)
- Categories: data_consistency, performance, security, functionality, integration
- Auto-generated defect numbers (DEF-001, DEF-002, etc.)
- Overdue detection based on due dates

## Environment Variables

- `APP_BASE_PATH`: Base path for API routes (default: empty)
- `DEBUG`: Enable debug mode (default: false)

## Architecture

- **FastAPI**: Modern Python web framework
- **In-Memory Storage**: Uses Python dictionaries for data persistence
- **Pydantic**: Data validation and serialization
- **Docker**: Containerized deployment

## Sample Data

The application includes sample migration services, parallel runs, and defects for testing and demonstration purposes.