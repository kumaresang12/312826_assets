# DevOps Pipeline Manager API

API for managing CI/CD pipelines, build configurations, and deployment environments.

## Features

- **Pipeline Management**: Create, update, delete, and trigger CI/CD pipelines
- **Build Tracking**: Monitor build status, logs, and history
- **Environment Management**: Configure development, staging, and production environments
- **Dashboard**: Aggregated statistics and recent build activity

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`.

### Using Docker

1. Build the Docker image:
```bash
docker build -t devops-pipeline-manager .
```

2. Run the container:
```bash
docker run -p 8000:8000 devops-pipeline-manager
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Pipelines
- `GET /api/v1/pipelines` - List all pipelines (with filtering and pagination)
- `POST /api/v1/pipelines` - Create a new pipeline
- `GET /api/v1/pipelines/{pipeline_id}` - Get pipeline by ID
- `PUT /api/v1/pipelines/{pipeline_id}` - Update a pipeline
- `DELETE /api/v1/pipelines/{pipeline_id}` - Delete a pipeline
- `POST /api/v1/pipelines/{pipeline_id}/trigger` - Trigger a pipeline build

### Builds
- `GET /api/v1/builds` - List all builds (with filtering and pagination)
- `GET /api/v1/builds/{build_id}` - Get build by ID
- `POST /api/v1/builds/{build_id}/cancel` - Cancel a running build

### Environments
- `GET /api/v1/environments` - List all environments
- `POST /api/v1/environments` - Create a new environment
- `GET /api/v1/environments/{environment_id}` - Get environment by ID
- `PUT /api/v1/environments/{environment_id}` - Update an environment
- `DELETE /api/v1/environments/{environment_id}` - Delete an environment

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This application uses an in-memory data store. All data is reset when the application restarts. Sample data is automatically seeded on startup.

## License

MIT