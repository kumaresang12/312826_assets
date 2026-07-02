# ETL Pipeline Manager API

API for managing dual-write ETL pipelines for SQL Server and Oracle extraction with MongoDB loading.

## Features

- **Pipeline Management**: Create, update, delete, pause, and resume ETL pipelines
- **Execution Tracking**: Monitor pipeline executions, cancel running jobs, retry failed ones
- **Transformation Rules**: Define field mappings, type conversions, denormalization, embedding, and aggregation rules
- **Validation Results**: Track data validation outcomes including row counts, checksums, referential integrity, and schema validation
- **Dashboard Statistics**: Get real-time overview of pipeline health and execution metrics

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
docker build -t etl-pipeline-manager .
```

2. Run the container:
```bash
docker run -p 8000:8000 etl-pipeline-manager
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Pipelines
- `GET /api/v1/pipelines` - List all pipelines (with filtering, sorting, pagination)
- `POST /api/v1/pipelines` - Create a new pipeline
- `GET /api/v1/pipelines/{id}` - Get pipeline details
- `PUT /api/v1/pipelines/{id}` - Update a pipeline
- `DELETE /api/v1/pipelines/{id}` - Delete a pipeline
- `POST /api/v1/pipelines/{id}/run` - Trigger pipeline execution
- `POST /api/v1/pipelines/{id}/pause` - Pause a pipeline
- `POST /api/v1/pipelines/{id}/resume` - Resume a paused pipeline

### Executions
- `GET /api/v1/executions` - List all executions
- `GET /api/v1/executions/{id}` - Get execution details
- `POST /api/v1/executions/{id}/cancel` - Cancel a running execution
- `POST /api/v1/executions/{id}/retry` - Retry a failed execution

### Transformation Rules
- `GET /api/v1/transformation-rules` - List all transformation rules
- `POST /api/v1/transformation-rules` - Create a new rule
- `GET /api/v1/transformation-rules/{id}` - Get rule details
- `PUT /api/v1/transformation-rules/{id}` - Update a rule
- `DELETE /api/v1/transformation-rules/{id}` - Delete a rule

### Validation Results
- `GET /api/v1/validation-results` - List validation results
- `GET /api/v1/validation-results/{id}` - Get validation result details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Health
- `GET /api/v1/health` - Health check endpoint

## Data Storage

This application uses in-memory storage for demonstration purposes. Data is seeded on startup with sample pipelines, executions, transformation rules, and validation results.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)