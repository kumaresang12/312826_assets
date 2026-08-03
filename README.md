# Migration Tracker API

API for tracking Angular-to-React migration waves, modules, and deployment status.

## Features

- **Modules**: Track migration modules with wave assignments and quality targets
- **Deployments**: Manage staged rollouts with status tracking and rollback support
- **Quality Metrics**: Monitor test coverage, bundle size, and performance metrics
- **Dashboard**: Aggregated statistics for migration progress

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`.

### Docker

```bash
# Build the image
docker build -t migration-tracker-api .

# Run the container
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{id}` - Get module by ID
- `PUT /api/v1/modules/{id}` - Update a module
- `DELETE /api/v1/modules/{id}` - Delete a module

### Deployments
- `GET /api/v1/deployments` - List all deployments
- `POST /api/v1/deployments` - Create a new deployment
- `GET /api/v1/deployments/{id}` - Get deployment by ID
- `PUT /api/v1/deployments/{id}` - Update a deployment
- `DELETE /api/v1/deployments/{id}` - Delete a deployment
- `POST /api/v1/deployments/{id}/rollback` - Trigger rollback

### Quality Metrics
- `GET /api/v1/quality-metrics` - List quality metrics
- `POST /api/v1/quality-metrics` - Record a quality metric
- `GET /api/v1/quality-metrics/{id}` - Get metric by ID
- `DELETE /api/v1/quality-metrics/{id}` - Delete a metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Migration summary statistics

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Module Status Flow

```
pending → in_progress → testing → deployed → stable
                                      ↓
                                  deployed (can move back from stable)
```

## Deployment Status Flow

```
pending → rolling_out → validating → completed
                    ↓            ↓
              rolled_back     failed
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for all routes (for reverse proxy) | `` |