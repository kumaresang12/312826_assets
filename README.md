# Migration Tracker API

API for tracking Vue to AngularJS migration progress, components, and test coverage.

## Features

- **Component Management**: Track migration components with status, priority, and hours tracking
- **Test Results**: Record and analyze test results with coverage metrics
- **Issue Tracking**: Track migration issues with severity and status
- **Dashboard Statistics**: Get aggregated migration progress statistics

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

3. Access the API at `http://localhost:8000`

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
- `GET /api/v1/health` - Service health check

### Components
- `GET /api/v1/components` - List all components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Test Results
- `GET /api/v1/test-results` - List all test results
- `POST /api/v1/test-results` - Record a new test result
- `GET /api/v1/test-results/{id}` - Get test result by ID
- `DELETE /api/v1/test-results/{id}` - Delete a test result

### Issues
- `GET /api/v1/issues` - List all issues
- `POST /api/v1/issues` - Create a new issue
- `GET /api/v1/issues/{id}` - Get issue by ID
- `PUT /api/v1/issues/{id}` - Update an issue
- `DELETE /api/v1/issues/{id}` - Delete an issue

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

## Query Parameters

### Components List
- `search` - Search by name or description
- `status` - Filter by status (pending, in_progress, migrated, validated)
- `migration_wave` - Filter by wave (foundation, core_services, critical_features, secondary_features, optimization)
- `component_type` - Filter by type (vue_component, vuex_store, router, service, directive)
- `sort_by` - Sort field (name, status, priority, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Results List
- `component_id` - Filter by component
- `test_type` - Filter by type (unit, integration, e2e)
- `passed` - Filter by pass/fail status
- `sort_by` - Sort field (run_at, coverage_percent, test_type)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Issues List
- `search` - Search by title or description
- `component_id` - Filter by component
- `severity` - Filter by severity (low, medium, high, critical)
- `issue_status` - Filter by status (open, in_progress, resolved, wont_fix)
- `sort_by` - Sort field (title, severity, issue_status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional, for reverse proxy deployments)

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`