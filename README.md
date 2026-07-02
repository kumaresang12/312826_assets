# ETL Pipeline Management API

API for managing dual-write ETL pipelines for SQL Server and Oracle to MongoDB migration.

## Features

- **Pipeline Management**: Create, update, delete, and execute ETL pipelines
- **Execution Tracking**: Monitor pipeline executions and their status
- **Transformation Rules**: Define field mappings, data conversions, embeddings, and denormalization rules
- **Validation Results**: Track data validation between source and target systems
- **Dashboard Statistics**: Real-time overview of pipeline health and metrics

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
docker build -t etl-pipeline-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 etl-pipeline-api
```

## API Endpoints

### Pipelines
- `GET /api/v1/pipelines` - List all pipelines with filtering
- `POST /api/v1/pipelines` - Create a new pipeline
- `GET /api/v1/pipelines/{id}` - Get pipeline details
- `PUT /api/v1/pipelines/{id}` - Update pipeline
- `DELETE /api/v1/pipelines/{id}` - Delete pipeline
- `POST /api/v1/pipelines/{id}/execute` - Execute pipeline

### Executions
- `GET /api/v1/executions` - List all executions
- `GET /api/v1/executions/{id}` - Get execution details
- `POST /api/v1/executions/{id}/cancel` - Cancel running execution

### Transformation Rules
- `GET /api/v1/transformation-rules` - List transformation rules
- `POST /api/v1/transformation-rules` - Create transformation rule
- `GET /api/v1/transformation-rules/{id}` - Get rule details
- `PUT /api/v1/transformation-rules/{id}` - Update rule
- `DELETE /api/v1/transformation-rules/{id}` - Delete rule

### Validation Results
- `GET /api/v1/validation-results` - List validation results
- `GET /api/v1/validation-results/{id}` - Get result details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Health Check
- `GET /api/v1/health` - Service health check

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Data Model

### Pipeline
- Defines source (SQL Server/Oracle) and target (MongoDB collection)
- Supports full, incremental, and dual-write sync modes
- Optional cron scheduling

### Execution
- Tracks individual pipeline runs
- Records processed/failed counts
- Supports cancellation of running executions

### Transformation Rule
- Field mapping between source and target schemas
- Data type conversions
- Document embedding and denormalization

### Validation Result
- Row count verification
- Checksum comparison
- Referential integrity checks
- Schema validation

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | "" |