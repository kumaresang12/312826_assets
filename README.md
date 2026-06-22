# Migration Management Service API

Django-based service for managing Java-to-Django migration workflows, service tracking, and migration task execution.

## Features

- **Service Management**: Track Java services being migrated to Django
- **Migration Tasks**: Create and manage migration tasks (API migration, data sync, schema migration, contract tests, traffic shift)
- **API Contracts**: Register and verify API endpoint parity between Java and Django implementations
- **Dashboard**: View aggregated statistics and recent activity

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

3. Access the API at `http://localhost:8000/api/v1`

### Docker

1. Build the image:
```bash
docker build -t migration-management-service .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-management-service
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Services
- `GET /api/v1/services` - List all services (with filtering, sorting, pagination)
- `POST /api/v1/services` - Create a new service
- `GET /api/v1/services/{service_id}` - Get service details
- `PUT /api/v1/services/{service_id}` - Update a service
- `DELETE /api/v1/services/{service_id}` - Delete a service

### Migration Tasks
- `GET /api/v1/migration-tasks` - List migration tasks
- `POST /api/v1/migration-tasks` - Create a migration task
- `GET /api/v1/migration-tasks/{task_id}` - Get task details
- `PUT /api/v1/migration-tasks/{task_id}` - Update a task
- `DELETE /api/v1/migration-tasks/{task_id}` - Delete a task
- `POST /api/v1/migration-tasks/{task_id}/execute` - Execute a task
- `POST /api/v1/migration-tasks/{task_id}/cancel` - Cancel a task

### API Contracts
- `GET /api/v1/api-contracts` - List API contracts
- `POST /api/v1/api-contracts` - Create an API contract
- `GET /api/v1/api-contracts/{contract_id}` - Get contract details
- `PUT /api/v1/api-contracts/{contract_id}` - Update a contract
- `DELETE /api/v1/api-contracts/{contract_id}` - Delete a contract
- `POST /api/v1/api-contracts/{contract_id}/verify` - Verify contract parity

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Services
- `search` - Search by name or description
- `status` - Filter by status (pending, in_progress, migrated, rolled_back)
- `source_framework` - Filter by source framework (spring_boot, spring_framework, java_ee)
- `sort_by` - Sort field (name, created_at, updated_at, progress_percent)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Migration Tasks
- `service_id` - Filter by service
- `status` - Filter by status (queued, running, completed, failed, cancelled)
- `task_type` - Filter by type (api_migration, data_sync, schema_migration, contract_test, traffic_shift)
- `search` - Search by task name
- `sort_by` - Sort field (name, created_at, started_at, completed_at, status)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

### API Contracts
- `service_id` - Filter by service
- `parity_status` - Filter by parity status (verified, mismatch, pending)
- `search` - Search by endpoint path
- `sort_by` - Sort field (endpoint_path, created_at, last_verified_at)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

## Sample Data

The application is pre-seeded with sample data including:
- 4 services with different migration statuses
- 5 migration tasks of various types
- 4 API contracts with different parity statuses

## License

MIT