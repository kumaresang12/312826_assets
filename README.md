# Migration Control Center API

API for managing Java-to-FastAPI migration cutover operations, including validation runs, performance tests, and system health monitoring.

## Features

- **Validation Runs**: Track and manage data reconciliation, feature parity, load tests, and integration validations
- **Performance Tests**: Monitor load testing with latency and throughput metrics
- **Cutover Events**: Schedule, execute, and track migration cutover events with rollback support
- **Dashboard**: Aggregated metrics and readiness tracking

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### Running the Application

```bash
# Development
python app.py

# Or using uvicorn directly
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

### Using Docker

```bash
# Build the image
docker build -t migration-control-center .

# Run the container
docker run -p 8000:8000 migration-control-center
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Validation Runs
- `GET /api/v1/validation-runs` - List all validation runs (with filtering, sorting, pagination)
- `POST /api/v1/validation-runs` - Create a new validation run
- `GET /api/v1/validation-runs/{id}` - Get validation run details
- `PUT /api/v1/validation-runs/{id}` - Update a validation run
- `DELETE /api/v1/validation-runs/{id}` - Delete a validation run
- `POST /api/v1/validation-runs/{id}/cancel` - Cancel a running validation

### Performance Tests
- `GET /api/v1/performance-tests` - List all performance tests
- `POST /api/v1/performance-tests` - Create a new performance test
- `GET /api/v1/performance-tests/{id}` - Get performance test details
- `PUT /api/v1/performance-tests/{id}` - Update a performance test
- `DELETE /api/v1/performance-tests/{id}` - Delete a performance test

### Cutover Events
- `GET /api/v1/cutover-events` - List all cutover events
- `POST /api/v1/cutover-events` - Schedule a new cutover event
- `GET /api/v1/cutover-events/{id}` - Get cutover event details
- `PUT /api/v1/cutover-events/{id}` - Update a cutover event
- `DELETE /api/v1/cutover-events/{id}` - Delete a cutover event
- `POST /api/v1/cutover-events/{id}/start` - Start a scheduled cutover
- `POST /api/v1/cutover-events/{id}/rollback` - Rollback an in-progress cutover

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated dashboard metrics

## API Documentation

Once running, access the interactive API documentation:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Data Storage

This application uses in-memory storage for demonstration purposes. Data is seeded on startup with sample records and will reset when the application restarts.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for reverse proxy setups | (empty) |

## License

MIT