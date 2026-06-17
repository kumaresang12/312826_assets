# DevOps Pipeline Manager API

API for managing CI/CD pipelines, builds, and deployment environments.

## Features

- **Pipelines**: Create, manage, and trigger CI/CD pipelines
- **Builds**: Track build history and status
- **Environments**: Configure deployment environments (development, staging, production)

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

3. Access the API at `http://localhost:8000/api/v1`

### Docker

1. Build the image:
```bash
docker build -t devops-pipeline-manager .
```

2. Run the container:
```bash
docker run -p 8000:8000 devops-pipeline-manager
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Pipelines
- `GET /api/v1/pipelines` - List all pipelines
- `POST /api/v1/pipelines` - Create a new pipeline
- `GET /api/v1/pipelines/{id}` - Get pipeline by ID
- `PUT /api/v1/pipelines/{id}` - Update a pipeline
- `DELETE /api/v1/pipelines/{id}` - Delete a pipeline
- `POST /api/v1/pipelines/{id}/trigger` - Trigger a pipeline build

### Builds
- `GET /api/v1/builds` - List all builds
- `GET /api/v1/builds/{id}` - Get build by ID
- `POST /api/v1/builds/{id}/cancel` - Cancel a running build

### Environments
- `GET /api/v1/environments` - List all environments
- `POST /api/v1/environments` - Create a new environment
- `GET /api/v1/environments/{id}` - Get environment by ID
- `PUT /api/v1/environments/{id}` - Update an environment
- `DELETE /api/v1/environments/{id}` - Delete an environment

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`