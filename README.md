# AWS Migration Tracker API

API for tracking AWS cloud migration workloads, applications, and validation status.

## Features

- **Applications Management**: Track applications being migrated with tier levels, migration strategies, and wave assignments
- **Migration Tasks**: Monitor migration tasks for database, cache, messaging, search, compute, and storage components
- **Validation Records**: Track data consistency, performance, security, and functional validation results
- **Dashboard Summary**: Get aggregated statistics across all migration activities

## Quick Start

### Using Python

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

1. Build the image:
```bash
docker build -t aws-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 aws-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Applications
- `GET /api/v1/applications` - List all applications with filtering and pagination
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{application_id}` - Get application by ID
- `PUT /api/v1/applications/{application_id}` - Update application
- `DELETE /api/v1/applications/{application_id}` - Delete application

### Migrations
- `GET /api/v1/migrations` - List all migration tasks with filtering
- `POST /api/v1/migrations` - Create a new migration task
- `GET /api/v1/migrations/{migration_id}` - Get migration by ID
- `PUT /api/v1/migrations/{migration_id}` - Update migration task
- `DELETE /api/v1/migrations/{migration_id}` - Delete migration task

### Validations
- `GET /api/v1/validations` - List all validation results
- `POST /api/v1/validations` - Create a new validation record
- `GET /api/v1/validations/{validation_id}` - Get validation by ID
- `PUT /api/v1/validations/{validation_id}` - Update validation record
- `DELETE /api/v1/validations/{validation_id}` - Delete validation record

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary statistics

## API Documentation

Once the application is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Query Parameters

### Applications List
- `search` - Search by name or description
- `tier` - Filter by tier level (1-5)
- `migration_strategy` - Filter by strategy (refactor, replatform, rehost)
- `status` - Filter by status (pending, in_progress, migrated, validated, failed)
- `wave` - Filter by migration wave (1-5)
- `sort_by` - Sort field (name, tier, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Migrations List
- `application_id` - Filter by application
- `task_type` - Filter by task type (database, cache, messaging, search, compute, storage)
- `status` - Filter by status (pending, in_progress, completed, failed, rollback)
- `sort_by` - Sort field (task_name, status, started_at, progress_percent)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Validations List
- `application_id` - Filter by application
- `validation_type` - Filter by type (data_consistency, performance, security, functional)
- `result` - Filter by result (pass, fail, warning, pending)
- `sort_by` - Sort field (validation_name, result, executed_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (useful for reverse proxy setups)

## Data Storage

This application uses an in-memory data store. Data will be reset when the application restarts. Sample seed data is automatically created on startup.