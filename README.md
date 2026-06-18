# AWS Amplify Migration Management API

API for managing React application migration to AWS Amplify, including deployment tracking, environment management, health monitoring, and validation reporting.

## Features

- **Deployment Management**: Create, track, and manage deployments with progressive rollout support
- **Environment Management**: Configure and monitor development, staging, and production environments
- **Validation Reports**: Track unit tests, integration tests, e2e tests, load tests, security scans, and performance reports
- **Dashboard**: Get summary statistics and health status at a glance

## Quick Start

### Local Development

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the server:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t amplify-migration-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 amplify-migration-api
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check endpoint

### Deployments
- `GET /api/v1/deployments` - List all deployments (with filtering, sorting, pagination)
- `POST /api/v1/deployments` - Create a new deployment
- `GET /api/v1/deployments/{deployment_id}` - Get deployment details
- `PUT /api/v1/deployments/{deployment_id}` - Update deployment
- `DELETE /api/v1/deployments/{deployment_id}` - Delete deployment (pending/failed only)
- `POST /api/v1/deployments/{deployment_id}/rollback` - Rollback deployment

### Environments
- `GET /api/v1/environments` - List all environments
- `POST /api/v1/environments` - Create a new environment
- `GET /api/v1/environments/{environment_id}` - Get environment details
- `PUT /api/v1/environments/{environment_id}` - Update environment
- `DELETE /api/v1/environments/{environment_id}` - Delete environment

### Validation Reports
- `GET /api/v1/validation-reports` - List validation reports
- `POST /api/v1/validation-reports` - Create a validation report
- `GET /api/v1/validation-reports/{report_id}` - Get report details
- `PUT /api/v1/validation-reports/{report_id}` - Update report
- `DELETE /api/v1/validation-reports/{report_id}` - Delete report

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | URL path prefix for the application | (empty) |

## Data Model

### Deployment
- Tracks deployment progress with statuses: pending, in_progress, completed, failed, rolled_back
- Supports progressive rollout via traffic_percentage
- Links to an environment

### Environment
- Types: development, staging, production
- Health statuses: healthy, degraded, unhealthy, maintenance
- Tracks metrics like uptime, response time, error rate

### Validation Report
- Types: unit_test, integration_test, e2e_test, load_test, security_scan, performance
- Tracks test results, coverage, and duration
- Links to a deployment

## Business Rules

1. Deployment status transitions:
   - `pending` → `in_progress`
   - `in_progress` → `completed`, `failed`, or `rolled_back`
   - `completed` → `rolled_back`

2. Traffic percentage can only increase (progressive rollout) except on rollback

3. Only pending or failed deployments can be deleted

4. Environments cannot be deleted if they have associated deployments

5. Validation report test counts must be consistent (passed + failed + skipped ≤ total)