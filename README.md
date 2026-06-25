# Batch Processing Platform API

API for managing batch processing workloads, job executions, and pipeline configurations.

## Features

- **Job Management**: Create, update, delete, and list batch jobs
- **Job Execution**: Trigger jobs manually and track execution history
- **Performance Metrics**: Monitor throughput, latency, memory, and CPU metrics
- **Filtering & Pagination**: Advanced filtering, sorting, and pagination support

## Quick Start

### Using Python

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

### Using Docker

```bash
# Build the image
docker build -t batch-processing-platform .

# Run the container
docker run -p 8000:8000 batch-processing-platform
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Jobs
- `GET /api/v1/jobs` - List all batch jobs
- `POST /api/v1/jobs` - Create a new job
- `GET /api/v1/jobs/{job_id}` - Get job details
- `PUT /api/v1/jobs/{job_id}` - Update a job
- `DELETE /api/v1/jobs/{job_id}` - Delete a job
- `POST /api/v1/jobs/{job_id}/trigger` - Trigger job execution

### Executions
- `GET /api/v1/executions` - List all executions
- `GET /api/v1/executions/{execution_id}` - Get execution details
- `POST /api/v1/executions/{execution_id}/cancel` - Cancel an execution

### Metrics
- `GET /api/v1/metrics` - List performance metrics
- `GET /api/v1/metrics/summary` - Get aggregated metrics summary

## Job Types

- **ETL**: Extract, Transform, Load operations
- **AGGREGATION**: Data aggregation and summarization
- **ANALYTICS**: Advanced analytics and machine learning

## Job Status

- `active`: Job is enabled and can be triggered
- `inactive`: Job is disabled
- `archived`: Job is archived for historical reference

## Execution Status

- `pending`: Execution is queued
- `running`: Execution is in progress
- `completed`: Execution finished successfully
- `failed`: Execution failed with errors
- `cancelled`: Execution was cancelled

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | `` |

## API Documentation

Once the server is running, access:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc