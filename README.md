# Migration Tracker API

API for tracking Java-to-Python microservice migration execution, parallel validation, and hypercare support.

## Features

- **Service Management**: Track microservices being migrated from Java to Python
- **Validation Tracking**: Record and monitor validation runs with quality metrics
- **Incident Management**: Track hypercare incidents during and after migration
- **Dashboard**: Get summary statistics on migration progress

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

3. Access the API at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Services
- `GET /api/v1/services` - List all services
- `POST /api/v1/services` - Create a new service
- `GET /api/v1/services/{service_id}` - Get service details
- `PUT /api/v1/services/{service_id}` - Update service
- `DELETE /api/v1/services/{service_id}` - Delete service

### Validations
- `GET /api/v1/validations` - List all validation runs
- `POST /api/v1/validations` - Record a new validation
- `GET /api/v1/validations/{validation_id}` - Get validation details
- `PUT /api/v1/validations/{validation_id}` - Update validation
- `DELETE /api/v1/validations/{validation_id}` - Delete validation

### Incidents
- `GET /api/v1/incidents` - List all incidents
- `POST /api/v1/incidents` - Report a new incident
- `GET /api/v1/incidents/{incident_id}` - Get incident details
- `PUT /api/v1/incidents/{incident_id}` - Update incident
- `DELETE /api/v1/incidents/{incident_id}` - Delete incident

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Service Statuses

- `pending` - Not yet started
- `in_progress` - Migration in progress
- `parallel_running` - Both Java and Python versions running
- `cutover` - Cutting over to Python
- `completed` - Migration complete
- `rolled_back` - Rolled back to Java

## Validation Quality Gates

Validations automatically pass if:
- Pylint score >= 8.0
- Unit test coverage >= 80%
- Integration test coverage >= 70%
- Contract tests passed
- No critical security vulnerabilities
- No high security vulnerabilities

## Incident Severities

- `critical` - Service down or major functionality impacted
- `high` - Significant impact on users
- `medium` - Moderate impact
- `low` - Minor issues

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`