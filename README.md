# Migration Tracker API

API for tracking Angular-to-React migration progress, components, and test coverage.

## Quick Start

### Local Development

1. Create a virtual environment:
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

The API will be available at `http://localhost:8000`.

### Docker

1. Build the image:
```bash
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Components
- `GET /api/v1/components` - List components with filtering and pagination
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get a component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Test Runs
- `GET /api/v1/test-runs` - List test runs with filtering
- `POST /api/v1/test-runs` - Create a new test run
- `GET /api/v1/test-runs/{id}` - Get a test run by ID
- `DELETE /api/v1/test-runs/{id}` - Delete a test run

### Waves
- `GET /api/v1/waves` - List all migration waves
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{id}` - Get a wave by ID
- `PUT /api/v1/waves/{id}` - Update a wave
- `DELETE /api/v1/waves/{id}` - Delete a wave

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated dashboard statistics

## Query Parameters

### Components List
- `search` - Search by component name (case-insensitive)
- `status` - Filter by status (pending, in_progress, migrated, verified)
- `wave` - Filter by wave number (1-5)
- `library` - Filter by source library
- `sort_by` - Sort field (name, status, wave, created_at, updated_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Runs List
- `component_id` - Filter by component
- `test_type` - Filter by type (unit, visual, e2e, accessibility)
- `result` - Filter by result (passed, failed, skipped)
- `sort_by` - Sort field (run_date, coverage_percent, test_type)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`