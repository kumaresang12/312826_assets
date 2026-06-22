# Cloud Migration Tracker API

API for tracking wave-based cloud migration of applications with deployment pipelines and validation gates.

## Features

- **Wave Management**: Organize migrations into numbered waves with scheduling
- **Application Tracking**: Track applications with database types, complexity, and dependencies
- **Deployment Pipeline**: Manage deployments with blue/green, canary, rolling strategies
- **Validation Gates**: Run data consistency, performance, integration, and security validations
- **Dashboard**: Get migration progress summary and statistics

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
docker build -t cloud-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 cloud-migration-tracker
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Waves
- `GET /api/v1/waves` - List waves
- `POST /api/v1/waves` - Create wave
- `GET /api/v1/waves/{wave_id}` - Get wave
- `PUT /api/v1/waves/{wave_id}` - Update wave
- `DELETE /api/v1/waves/{wave_id}` - Delete wave

### Applications
- `GET /api/v1/applications` - List applications
- `POST /api/v1/applications` - Create application
- `GET /api/v1/applications/{application_id}` - Get application
- `PUT /api/v1/applications/{application_id}` - Update application
- `DELETE /api/v1/applications/{application_id}` - Delete application

### Deployments
- `GET /api/v1/deployments` - List deployments
- `POST /api/v1/deployments` - Create deployment
- `GET /api/v1/deployments/{deployment_id}` - Get deployment
- `PUT /api/v1/deployments/{deployment_id}` - Update deployment
- `DELETE /api/v1/deployments/{deployment_id}` - Delete deployment
- `POST /api/v1/deployments/{deployment_id}/rollback` - Rollback deployment

### Validations
- `GET /api/v1/validations` - List validations
- `POST /api/v1/validations` - Create validation
- `GET /api/v1/validations/{validation_id}` - Get validation
- `PUT /api/v1/validations/{validation_id}` - Update validation
- `DELETE /api/v1/validations/{validation_id}` - Delete validation

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration summary

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses an in-memory data store. Data is persisted only for the lifetime of the process. Sample data is automatically seeded on startup.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for reverse proxy setups | (empty) |