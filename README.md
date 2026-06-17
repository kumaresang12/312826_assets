# Migration Tracker API

API for tracking Angular component migrations, test suites, and support incidents during hypercare phase.

## Features

- **Component Tracking**: Track Angular components being migrated, including status, priority, and assignee
- **Test Suite Management**: Manage test suites for unit, integration, and e2e testing
- **Incident Tracking**: Log and track support incidents during the hypercare phase
- **Dashboard Statistics**: Get aggregated statistics for monitoring migration progress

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

Or using uvicorn directly:
```bash
uvicorn src.main:app --reload
```

The API will be available at `http://localhost:8000`.

### Docker

Build and run with Docker:

```bash
docker build -t migration-tracker .
docker run -p 8000:8000 migration-tracker
```

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Components
- `GET /api/v1/components` - List all components (with filtering and pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get a single component
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Test Suites
- `GET /api/v1/test-suites` - List all test suites (with filtering and pagination)
- `POST /api/v1/test-suites` - Create a new test suite
- `GET /api/v1/test-suites/{test_suite_id}` - Get a single test suite
- `PUT /api/v1/test-suites/{test_suite_id}` - Update a test suite
- `DELETE /api/v1/test-suites/{test_suite_id}` - Delete a test suite

### Incidents
- `GET /api/v1/incidents` - List all incidents (with filtering and pagination)
- `POST /api/v1/incidents` - Create a new incident
- `GET /api/v1/incidents/{incident_id}` - Get a single incident
- `PUT /api/v1/incidents/{incident_id}` - Update an incident
- `DELETE /api/v1/incidents/{incident_id}` - Delete an incident

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

Most list endpoints support the following query parameters:
- `search` - Search by name/title (case-insensitive)
- `sort_by` - Field to sort by (default: `created_at`)
- `order` - Sort order: `asc` or `desc` (default: `desc`)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

Additional filters are available per entity type (status, priority, severity, etc.).

## Data Model

### Component
- `id`: UUID (auto-generated)
- `name`: String (required, max 200 chars)
- `description`: String (optional, max 1000 chars)
- `original_path`: String (required, max 500 chars)
- `target_path`: String (optional, max 500 chars)
- `priority`: Enum (low, medium, high, critical)
- `status`: Enum (pending, in_progress, migrated, tested, deployed)
- `assignee`: String (optional, max 100 chars)
- `notes`: String (optional, max 2000 chars)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

### Test Suite
- `id`: UUID (auto-generated)
- `name`: String (required, max 200 chars)
- `description`: String (optional, max 1000 chars)
- `component_id`: UUID (required, foreign key to Component)
- `test_type`: Enum (unit, integration, e2e)
- `framework`: Enum (jasmine_karma, cypress, jest)
- `status`: Enum (not_started, writing, passing, failing)
- `test_count`: Integer (non-negative)
- `passing_count`: Integer (non-negative)
- `file_path`: String (optional, max 500 chars)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

### Incident
- `id`: UUID (auto-generated)
- `incident_number`: String (auto-generated, e.g., INC-001)
- `title`: String (required, max 300 chars)
- `description`: String (optional, max 5000 chars)
- `component_id`: UUID (optional, foreign key to Component)
- `severity`: Enum (low, medium, high, critical)
- `status`: Enum (open, investigating, resolved, closed)
- `reporter`: String (optional, max 100 chars)
- `assignee`: String (optional, max 100 chars)
- `resolution`: String (optional, max 2000 chars)
- `created_at`: DateTime (auto-generated)
- `updated_at`: DateTime (auto-updated)

## Environment Variables

- `APP_BASE_PATH`: Optional base path for deployment behind a reverse proxy

## License

MIT