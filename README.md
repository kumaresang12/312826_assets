# DevOps Project Management API

API for managing development projects, build pipelines, and deployment environments.

## Features

- **Projects**: Create and manage development projects with framework configuration
- **Pipelines**: Track build pipelines with status, logs, and duration
- **Environments**: Manage deployment environments (development, staging, production)
- **Deployments**: Deploy successful pipelines to environments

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

Or using uvicorn directly:
```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t devops-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 devops-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Projects
- `GET /api/v1/projects` - List all projects (with filtering, sorting, pagination)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Pipelines
- `GET /api/v1/pipelines` - List all pipelines (with filtering, sorting, pagination)
- `POST /api/v1/pipelines` - Create a new pipeline
- `GET /api/v1/pipelines/{pipeline_id}` - Get pipeline details
- `DELETE /api/v1/pipelines/{pipeline_id}` - Delete a pipeline
- `POST /api/v1/pipelines/{pipeline_id}/cancel` - Cancel a running pipeline
- `POST /api/v1/pipelines/{pipeline_id}/retry` - Retry a failed pipeline

### Environments
- `GET /api/v1/environments` - List all environments (with filtering, sorting, pagination)
- `POST /api/v1/environments` - Create a new environment
- `GET /api/v1/environments/{environment_id}` - Get environment details
- `PUT /api/v1/environments/{environment_id}` - Update an environment
- `DELETE /api/v1/environments/{environment_id}` - Delete an environment
- `POST /api/v1/environments/{environment_id}/deploy` - Deploy to environment

## Query Parameters

### Projects List
- `search` - Search by name or description
- `status` - Filter by status (active, archived, draft)
- `framework` - Filter by framework (angular, react, vue, nextjs)
- `sort_by` - Sort field (name, created_at, updated_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Pipelines List
- `project_id` - Filter by project
- `status` - Filter by status (pending, running, success, failed, cancelled)
- `trigger_type` - Filter by trigger (manual, push, pull_request, scheduled)
- `sort_by` - Sort field (created_at, started_at, finished_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Environments List
- `project_id` - Filter by project
- `type` - Filter by type (development, staging, production)
- `sort_by` - Sort field (name, created_at, last_deployed_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Sample Data

The API is pre-seeded with sample data including:
- 4 projects (React, Vue, Next.js, Angular)
- 4 pipelines with various statuses
- 7 environments across projects