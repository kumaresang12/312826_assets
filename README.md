# Cloud Landing Zone Manager API

API for managing cloud landing zone infrastructure including network resources, compute instances, storage, and deployment pipelines.

## Features

- **Resource Management**: Create, read, update, and delete infrastructure resources (network, compute, storage, security)
- **Pipeline Management**: Manage deployment pipelines with support for Terraform, Pulumi, and CloudFormation
- **Execution Tracking**: Trigger and monitor pipeline executions with full lifecycle management
- **Dashboard**: Get summary statistics and recent activity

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

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t cloud-landing-zone-manager .
```

2. Run the container:
```bash
docker run -p 8000:8000 cloud-landing-zone-manager
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Resources
- `GET /api/v1/resources` - List all resources with filtering and pagination
- `POST /api/v1/resources` - Create a new resource
- `GET /api/v1/resources/{id}` - Get resource by ID
- `PUT /api/v1/resources/{id}` - Update a resource
- `DELETE /api/v1/resources/{id}` - Delete a resource

### Pipelines
- `GET /api/v1/pipelines` - List all pipelines with filtering and pagination
- `POST /api/v1/pipelines` - Create a new pipeline
- `GET /api/v1/pipelines/{id}` - Get pipeline by ID
- `PUT /api/v1/pipelines/{id}` - Update a pipeline
- `DELETE /api/v1/pipelines/{id}` - Delete a pipeline
- `POST /api/v1/pipelines/{id}/trigger` - Trigger pipeline execution

### Executions
- `GET /api/v1/executions` - List all executions with filtering and pagination
- `GET /api/v1/executions/{id}` - Get execution by ID
- `POST /api/v1/executions/{id}/cancel` - Cancel a running execution

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Data Model

### Resource Types
- `network` - Network infrastructure (VPCs, subnets)
- `compute` - Compute instances (EC2, containers)
- `storage` - Storage resources (S3, EBS)
- `security` - Security resources (WAF, security groups)

### Resource Status
- `provisioning` - Resource is being created
- `active` - Resource is active and operational
- `failed` - Resource creation/operation failed
- `terminated` - Resource has been terminated

### Pipeline Status
- `idle` - Pipeline is not running
- `running` - Pipeline is currently executing
- `success` - Last execution succeeded
- `failed` - Last execution failed

### Execution Status
- `pending` - Execution is queued
- `running` - Execution is in progress
- `success` - Execution completed successfully
- `failed` - Execution failed
- `cancelled` - Execution was cancelled

### IaC Frameworks
- `terraform` - HashiCorp Terraform
- `pulumi` - Pulumi
- `cloudformation` - AWS CloudFormation

### Environments
- `development` - Development environment
- `staging` - Staging environment
- `production` - Production environment