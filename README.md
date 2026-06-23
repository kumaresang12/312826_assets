# ETL Migration Pipeline Management API

API for managing automated ETL pipelines, migration jobs, and compliance checkpoints for enterprise PHP-to-Drupal migrations.

## Features

- **Pipeline Management**: Create, update, delete, and execute ETL pipelines
- **Migration Jobs**: Track and manage migration job execution with pause/resume/rollback capabilities
- **Compliance Checkpoints**: Automated checkpoint creation based on data sensitivity levels
- **Dashboard Statistics**: Real-time metrics on pipeline status, job progress, and compliance rates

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t etl-migration-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 etl-migration-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Pipelines
- `GET /api/v1/pipelines` - List all pipelines (with filtering, sorting, pagination)
- `POST /api/v1/pipelines` - Create a new pipeline
- `GET /api/v1/pipelines/{id}` - Get pipeline details
- `PUT /api/v1/pipelines/{id}` - Update a pipeline
- `DELETE /api/v1/pipelines/{id}` - Delete a pipeline
- `POST /api/v1/pipelines/{id}/execute` - Execute a pipeline (creates migration job)

### Migration Jobs
- `GET /api/v1/migration-jobs` - List all migration jobs
- `GET /api/v1/migration-jobs/{id}` - Get job details
- `POST /api/v1/migration-jobs/{id}/pause` - Pause a running job
- `POST /api/v1/migration-jobs/{id}/resume` - Resume a paused job
- `POST /api/v1/migration-jobs/{id}/rollback` - Rollback a job

### Checkpoints
- `GET /api/v1/checkpoints` - List compliance checkpoints
- `GET /api/v1/checkpoints/{id}` - Get checkpoint details
- `POST /api/v1/checkpoints/{id}/review` - Submit review decision

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Data Sensitivity Levels

- **restricted**: Requires all checkpoint types (data_classification, compliance_validation, crb_approval, reconciliation)
- **confidential**: Requires data_classification, compliance_validation, reconciliation
- **internal**: Requires compliance_validation, reconciliation

## Pipeline Status Workflow

```
draft → pending_approval → approved → running → (paused ↔ running) → completed | failed | rolled_back
```

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`