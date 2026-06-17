# Migration Testing & Validation Platform API

API for managing database migration testing, validation, and quality governance.

## Features

- **Migration Management**: Create, track, and manage database migration projects
- **Test Execution**: Define and run various test types (unit, functional, technology, acceptance, performance)
- **Data Validation**: Validate data integrity with row counts, checksums, null audits, and key integrity checks
- **Dashboard**: Get aggregated statistics across all migrations, tests, and validations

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

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t migration-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-platform
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Migrations
- `GET /api/v1/migrations` - List all migrations (with filtering, sorting, pagination)
- `POST /api/v1/migrations` - Create a new migration
- `GET /api/v1/migrations/{id}` - Get migration by ID
- `PUT /api/v1/migrations/{id}` - Update migration
- `DELETE /api/v1/migrations/{id}` - Delete migration

### Test Executions
- `GET /api/v1/test-executions` - List all test executions
- `POST /api/v1/test-executions` - Create a new test execution
- `GET /api/v1/test-executions/{id}` - Get test execution by ID
- `PUT /api/v1/test-executions/{id}` - Update test execution
- `DELETE /api/v1/test-executions/{id}` - Delete test execution

### Validations
- `GET /api/v1/validations` - List all validations
- `POST /api/v1/validations` - Create a new validation
- `GET /api/v1/validations/{id}` - Get validation by ID
- `PUT /api/v1/validations/{id}` - Update validation
- `DELETE /api/v1/validations/{id}` - Delete validation
- `POST /api/v1/validations/{id}/run` - Execute a validation check

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated statistics

## Migration Statuses
- `planning` - Initial planning phase
- `in_progress` - Migration actively being worked on
- `testing` - In testing phase
- `completed` - Successfully completed
- `failed` - Migration failed

## Test Types
- `unit` - Unit tests for schema/data type validation
- `functional` - Functional workflow tests
- `technology` - Technology-specific tests
- `acceptance` - User acceptance tests
- `performance` - Performance benchmarks

## Validation Types
- `row_count` - Row count comparison
- `checksum` - Data checksum validation
- `null_audit` - NULL value audit
- `fk_integrity` - Foreign key integrity check
- `pk_integrity` - Primary key integrity check
- `performance` - Performance validation

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |