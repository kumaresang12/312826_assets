# Cloud Migration Tracker API

API for tracking and managing cloud migration workloads, validation checkpoints, and configuration documentation.

## Features

- **Workloads**: Track migration workloads with status, wave, and migration pattern
- **Validations**: Manage validation checkpoints for each workload
- **Configurations**: Store configuration documents like IaC templates, runbooks, and security policies
- **Dashboard**: View aggregated statistics for migration progress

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
docker build -t cloud-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 cloud-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Workloads
- `GET /api/v1/workloads` - List all workloads (supports filtering, sorting, pagination)
- `POST /api/v1/workloads` - Create a new workload
- `GET /api/v1/workloads/{id}` - Get workload details
- `PUT /api/v1/workloads/{id}` - Update a workload
- `DELETE /api/v1/workloads/{id}` - Delete a workload

### Validations
- `GET /api/v1/validations` - List all validations
- `POST /api/v1/validations` - Create a validation checkpoint
- `GET /api/v1/validations/{id}` - Get validation details
- `PUT /api/v1/validations/{id}` - Update a validation
- `DELETE /api/v1/validations/{id}` - Delete a validation

### Configurations
- `GET /api/v1/configurations` - List all configurations
- `POST /api/v1/configurations` - Create a configuration document
- `GET /api/v1/configurations/{id}` - Get configuration details
- `PUT /api/v1/configurations/{id}` - Update a configuration
- `DELETE /api/v1/configurations/{id}` - Delete a configuration

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

## Query Parameters

### Workloads List
- `search` - Search by workload name
- `wave` - Filter by wave (wave_1, wave_2, wave_3, wave_4)
- `status` - Filter by status (pending, in_progress, validating, completed, failed)
- `migration_pattern` - Filter by pattern (rehost, replatform, refactor, rearchitect)
- `sort_by` - Sort field (name, wave, status, target_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (1-100)

### Validations List
- `workload_id` - Filter by workload
- `validation_type` - Filter by type (performance, security, disaster_recovery, integration, uat, parallel_run)
- `status` - Filter by status (not_started, in_progress, passed, failed, blocked)

### Configurations List
- `workload_id` - Filter by workload
- `doc_type` - Filter by document type (iac_template, network_diagram, security_policy, runbook, compliance_report)
- `search` - Search by title

## Data Model

### Workload
- Represents a migration workload with source system, target service, wave assignment
- Auto-generates workload_number (WL-001, WL-002, etc.)
- Tracks validation counts automatically

### Validation
- Checkpoint for validating migration quality
- Auto-sets completed_date when status changes to passed/failed

### Configuration
- Documentation for infrastructure and processes
- Auto-increments version when content is updated

## Sample Data

The application seeds sample data on startup including:
- 4 workloads across different waves and patterns
- 5 validation checkpoints in various states
- 4 configuration documents of different types