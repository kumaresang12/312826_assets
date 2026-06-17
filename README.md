# Database Migration Validation Platform API

API for managing Oracle to PostgreSQL database migration validation, testing, and sign-off workflows.

## Features

- **Migration Management**: Create and track database migration projects
- **Validation Testing**: Run various validation tests (row count, checksum, constraints, performance, etc.)
- **Sign-off Workflow**: Manage technical, QA, UAT, and Go/No-Go approvals
- **Summary Dashboard**: Get comprehensive migration status summaries

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t db-migration-platform .

# Run the container
docker run -p 8000:8000 db-migration-platform
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Migrations
- `GET /api/v1/migrations` - List all migration projects
- `POST /api/v1/migrations` - Create a new migration project
- `GET /api/v1/migrations/{id}` - Get migration details
- `PUT /api/v1/migrations/{id}` - Update a migration
- `DELETE /api/v1/migrations/{id}` - Delete a migration
- `GET /api/v1/migrations/{id}/summary` - Get validation summary

### Validations
- `GET /api/v1/validations` - List all validation tests
- `POST /api/v1/validations` - Create a new validation test
- `GET /api/v1/validations/{id}` - Get validation details
- `PUT /api/v1/validations/{id}` - Update a validation
- `DELETE /api/v1/validations/{id}` - Delete a validation
- `POST /api/v1/validations/{id}/execute` - Execute a validation test

### Sign-offs
- `GET /api/v1/signoffs` - List all sign-off records
- `POST /api/v1/signoffs` - Create a new sign-off
- `GET /api/v1/signoffs/{id}` - Get sign-off details
- `PUT /api/v1/signoffs/{id}` - Update a sign-off
- `DELETE /api/v1/signoffs/{id}` - Delete a sign-off

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Migration
- Represents a database migration project
- Tracks source/target databases, conversion rates, and status
- Status: pending, in_progress, completed, failed, rolled_back

### Validation
- Represents a validation test for a migration
- Types: row_count, checksum, constraint, referential_integrity, performance, functional
- Status: pending, running, passed, failed

### Signoff
- Represents an approval record for a migration
- Types: technical, qa, uat, go_nogo
- Decision: pending, approved, rejected

## Business Rules

1. Go/No-Go signoff cannot be approved until Technical, QA, and UAT signoffs are approved
2. Migration status auto-transitions based on validation results
3. One signoff per type per migration (unique constraint)
4. Validation variance is calculated as percentage difference between Oracle and PostgreSQL values