# Microservices Migration API

API for migrating Java REST microservices to Django REST Framework.

## Features

- **Service Management**: Track Java microservices and their migration progress
- **Endpoint Tracking**: Monitor individual REST endpoints migration status
- **Test Results**: Record and track testing results for migrated services
- **Migration Analytics**: Track completion rates and migration health

## Quick Start

### Local Development

1. **Install dependencies**:
```bash
pip install -r requirements.txt
```

2. **Run the application**:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

1. **Build the image**:
```bash
docker build -t microservices-migration-api .
```

2. **Run the container**:
```bash
docker run -p 8000:8000 microservices-migration-api
```

## API Documentation

- **Interactive API docs**: `http://localhost:8000/docs`
- **OpenAPI spec**: `http://localhost:8000/openapi.json`

## API Endpoints

### Services
- `GET /api/v1/services` - List all services with filtering and pagination
- `POST /api/v1/services` - Create a new service
- `GET /api/v1/services/{id}` - Get service details
- `PUT /api/v1/services/{id}` - Update service
- `DELETE /api/v1/services/{id}` - Delete service

### Endpoints
- `GET /api/v1/endpoints` - List all endpoints with filtering
- `POST /api/v1/endpoints` - Create a new endpoint
- `GET /api/v1/endpoints/{id}` - Get endpoint details
- `PUT /api/v1/endpoints/{id}` - Update endpoint
- `DELETE /api/v1/endpoints/{id}` - Delete endpoint

### Test Results
- `GET /api/v1/test-results` - List test results with filtering
- `POST /api/v1/test-results` - Create test result
- `GET /api/v1/test-results/{id}` - Get test result details
- `PUT /api/v1/test-results/{id}` - Update test result
- `DELETE /api/v1/test-results/{id}` - Delete test result

## Data Models

### Service Types
- `auth` - Authentication services
- `order` - Order management services
- `inventory` - Inventory tracking services
- `notification` - Notification services
- `reporting` - Reporting and analytics services

### Migration Status
- `pending` - Not yet started
- `migrating` - Migration in progress
- `completed` - Migration finished successfully
- `failed` - Migration failed

### Test Types
- `authentication` - Auth/login tests
- `authorization` - Permission/scope tests
- `contract` - API contract validation
- `regression` - Regression testing
- `performance` - Performance benchmarks
- `integration` - Integration tests

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for the API (default: empty)

## Development

The application uses in-memory storage with sample data automatically seeded on startup. Data includes:

- 4 sample services (auth, order, inventory, notification)
- Sample endpoints for each service
- Test results with various statuses
- Realistic migration progress states

### Project Structure

```
src/
├── __init__.py
├── database.py      # In-memory store management
├── models.py        # Data model definitions
├── schemas.py       # Pydantic request/response models
├── main.py          # FastAPI application setup
├── routes/
│   └── api.py       # API route handlers
└── services/
    └── core.py      # Business logic and data operations
```

### Business Rules

- Services track Java endpoint counts vs migrated endpoint counts
- Endpoints must belong to existing services
- Test results can be linked to services and optionally to specific endpoints
- Services auto-update status based on endpoint migration progress
- Cascade deletion: deleting services removes their endpoints and test results
- Performance tests validate execution time against baseline (10% threshold)