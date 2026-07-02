# ETL Pipeline Management API

API for managing dual-write ETL pipelines for SQL Server and Oracle extraction with MongoDB loading.

## Features

- **Pipeline Management**: Create, update, start, pause, and delete ETL pipelines
- **Sync Job Tracking**: Monitor synchronization jobs with status tracking and retry capabilities
- **Transformation Rules**: Define field mappings and data transformations between sources and targets
- **Error Logging**: Track and resolve errors with detailed logging and resolution workflow
- **Dashboard Statistics**: Get real-time overview of pipeline health and job status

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

3. Access the API at http://localhost:8000

### Docker

1. Build the image:
```bash
docker build -t etl-pipeline-management .
```

2. Run the container:
```bash
docker run -p 8000:8000 etl-pipeline-management
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Pipelines
- `GET /api/v1/pipelines` - List all pipelines
- `POST /api/v1/pipelines` - Create a new pipeline
- `GET /api/v1/pipelines/{pipeline_id}` - Get pipeline details
- `PUT /api/v1/pipelines/{pipeline_id}` - Update pipeline
- `DELETE /api/v1/pipelines/{pipeline_id}` - Delete pipeline
- `POST /api/v1/pipelines/{pipeline_id}/start` - Start pipeline
- `POST /api/v1/pipelines/{pipeline_id}/pause` - Pause pipeline

### Sync Jobs
- `GET /api/v1/sync-jobs` - List all sync jobs
- `POST /api/v1/sync-jobs` - Create a new sync job
- `GET /api/v1/sync-jobs/{job_id}` - Get sync job details
- `DELETE /api/v1/sync-jobs/{job_id}` - Delete sync job
- `POST /api/v1/sync-jobs/{job_id}/retry` - Retry failed job

### Transformation Rules
- `GET /api/v1/transformation-rules` - List all transformation rules
- `POST /api/v1/transformation-rules` - Create a new rule
- `GET /api/v1/transformation-rules/{rule_id}` - Get rule details
- `PUT /api/v1/transformation-rules/{rule_id}` - Update rule
- `DELETE /api/v1/transformation-rules/{rule_id}` - Delete rule

### Error Logs
- `GET /api/v1/error-logs` - List all error logs
- `GET /api/v1/error-logs/{log_id}` - Get error log details
- `POST /api/v1/error-logs/{log_id}/resolve` - Mark error as resolved

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Data Model

### Pipeline
- Supports SQL Server and Oracle as source databases
- Target collections: customers, products, orders, inventory
- Configurable sync intervals (1-1440 minutes) and batch sizes (100-10000)
- Status tracking: active, paused, error, completed

### Sync Job
- Job types: full_sync, incremental, validation, reconciliation
- Status tracking: pending, running, completed, failed
- Records processed/failed counting
- Duration tracking

### Transformation Rule
- Transformation types: direct_map, type_cast, concatenate, split, lookup, embed_document, custom_expression
- Custom expressions for complex transformations
- Default value support

### Error Log
- Severity levels: warning, error, critical
- Resolution workflow with notes
- Source record tracking for debugging

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path for reverse proxy deployments | (empty) |