# Migration Hypercare Dashboard API

API for managing PHP to FastAPI migration with catalog/inventory synchronization, reconciliation, and exception handling.

## Features

- **Sync Jobs Management**: Create, update, trigger, and monitor synchronization jobs
- **Exception Handling**: Track and resolve data reconciliation exceptions
- **Audit Logging**: Complete audit trail for all operations
- **Dashboard**: Real-time summary statistics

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
docker build -t migration-hypercare-dashboard .

# Run the container
docker run -p 8000:8000 migration-hypercare-dashboard
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Sync Jobs
- `GET /api/v1/sync-jobs` - List all sync jobs
- `POST /api/v1/sync-jobs` - Create a new sync job
- `GET /api/v1/sync-jobs/{id}` - Get sync job details
- `PUT /api/v1/sync-jobs/{id}` - Update a sync job
- `DELETE /api/v1/sync-jobs/{id}` - Delete a sync job
- `POST /api/v1/sync-jobs/{id}/trigger` - Trigger a sync job

### Exceptions
- `GET /api/v1/exceptions` - List all exceptions
- `POST /api/v1/exceptions` - Create an exception
- `GET /api/v1/exceptions/{id}` - Get exception details
- `PUT /api/v1/exceptions/{id}` - Update an exception
- `DELETE /api/v1/exceptions/{id}` - Delete an exception
- `POST /api/v1/exceptions/{id}/approve` - Approve an exception
- `POST /api/v1/exceptions/{id}/reject` - Reject an exception

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs
- `GET /api/v1/audit-logs/{id}` - Get audit log details

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Sync Job
- Tracks synchronization jobs between source systems and FastAPI
- Supports scheduling via cron expressions
- Status: PENDING, RUNNING, COMPLETED, FAILED, CANCELLED

### Exception
- Records data reconciliation issues
- Types: DATA_MISMATCH, MISSING_RECORD, DUPLICATE, VALIDATION_ERROR, SYNC_FAILURE
- Severity: LOW, MEDIUM, HIGH, CRITICAL
- Workflow: OPEN → UNDER_REVIEW → APPROVED/REJECTED

### Audit Log
- Immutable record of all system actions
- Tracks entity changes with old/new values