# CLI Migration Manager API

API for managing C++ to Python CLI utility migration projects, tracking utilities, migration jobs, and test results.

## Quick Start

### Local Development

1. Create virtual environment:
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

### Docker

Build and run with Docker:

```bash
docker build -t cli-migration-manager .
docker run -p 8000:8000 cli-migration-manager
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Utilities
- `GET /api/v1/utilities` - List all CLI utilities (with filtering, sorting, pagination)
- `POST /api/v1/utilities` - Create a new CLI utility
- `GET /api/v1/utilities/{utility_id}` - Get utility by ID
- `PUT /api/v1/utilities/{utility_id}` - Update a utility
- `DELETE /api/v1/utilities/{utility_id}` - Delete a utility

### Migration Jobs
- `GET /api/v1/migration-jobs` - List all migration jobs
- `POST /api/v1/migration-jobs` - Create a new migration job
- `GET /api/v1/migration-jobs/{job_id}` - Get migration job by ID
- `PUT /api/v1/migration-jobs/{job_id}` - Update a migration job
- `DELETE /api/v1/migration-jobs/{job_id}` - Delete a migration job

### Test Results
- `GET /api/v1/test-results` - List all test results
- `POST /api/v1/test-results` - Create a new test result
- `GET /api/v1/test-results/{result_id}` - Get test result by ID
- `DELETE /api/v1/test-results/{result_id}` - Delete a test result

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated dashboard statistics

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data persists only during the application runtime and includes sample seed data on startup.