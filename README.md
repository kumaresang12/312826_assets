# Cloud Migration Manager API

API for managing cloud landing zone configuration and application migration tasks.

## Features

- **Resource Management**: Create, read, update, and delete cloud resources (compute, storage, network, security)
- **Migration Tasks**: Manage application migration tasks with status tracking, execution, and rollback capabilities
- **Deployment Pipelines**: Configure and trigger infrastructure-as-code deployment pipelines
- **Dashboard Statistics**: Aggregate view of resources, migrations, and pipelines status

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
docker build -t cloud-migration-manager .

# Run the container
docker run -p 8000:8000 cloud-migration-manager
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Resources
- `GET /api/v1/resources` - List all cloud resources (with filtering and pagination)
- `POST /api/v1/resources` - Create a new cloud resource
- `GET /api/v1/resources/{resource_id}` - Get a specific resource
- `PUT /api/v1/resources/{resource_id}` - Update a resource
- `DELETE /api/v1/resources/{resource_id}` - Delete a resource

### Migrations
- `GET /api/v1/migrations` - List all migration tasks (with filtering and pagination)
- `POST /api/v1/migrations` - Create a new migration task
- `GET /api/v1/migrations/{migration_id}` - Get a specific migration
- `PUT /api/v1/migrations/{migration_id}` - Update a migration
- `DELETE /api/v1/migrations/{migration_id}` - Delete a migration
- `POST /api/v1/migrations/{migration_id}/execute` - Execute a pending migration
- `POST /api/v1/migrations/{migration_id}/rollback` - Rollback a migration

### Pipelines
- `GET /api/v1/pipelines` - List all deployment pipelines
- `POST /api/v1/pipelines` - Create a new pipeline
- `GET /api/v1/pipelines/{pipeline_id}` - Get a specific pipeline
- `PUT /api/v1/pipelines/{pipeline_id}` - Update a pipeline
- `DELETE /api/v1/pipelines/{pipeline_id}` - Delete a pipeline
- `POST /api/v1/pipelines/{pipeline_id}/trigger` - Trigger a pipeline run

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated statistics

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Resource Types

- `compute` - Compute instances and clusters
- `storage` - Storage buckets and volumes
- `network` - VPCs, subnets, and networking components
- `security` - Security groups, firewalls, and WAFs

## Migration Statuses

- `pending` - Migration created but not started
- `in_progress` - Migration is currently running
- `completed` - Migration completed successfully
- `failed` - Migration failed
- `rolled_back` - Migration was rolled back

## Pipeline IaC Tools

- `terraform` - HashiCorp Terraform
- `pulumi` - Pulumi
- `cloudformation` - AWS CloudFormation
- `ansible` - Ansible