# Migration Tracker API

API for tracking PHP-to-Python codebase migration projects, applications, and issues.

## Features

- Track applications being migrated from PHP to Python
- Manage migration issues with severity and status tracking
- Record test runs with coverage and execution metrics
- Dashboard statistics for migration progress overview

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

The API will be available at `http://localhost:8000`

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

### Applications
- `GET /api/v1/applications` - List all applications
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application

### Issues
- `GET /api/v1/issues` - List all issues
- `POST /api/v1/issues` - Create a new issue
- `GET /api/v1/issues/{id}` - Get issue details
- `PUT /api/v1/issues/{id}` - Update an issue
- `DELETE /api/v1/issues/{id}` - Delete an issue

### Test Runs
- `GET /api/v1/test-runs` - List all test runs
- `POST /api/v1/test-runs` - Create a new test run
- `GET /api/v1/test-runs/{id}` - Get test run details
- `PUT /api/v1/test-runs/{id}` - Update a test run
- `DELETE /api/v1/test-runs/{id}` - Delete a test run

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

## Query Parameters

### Applications List
- `search` - Search by application name
- `status` - Filter by status (pending, in_progress, testing, deployed, decommissioned)
- `sort_by` - Sort field (name, lines_of_code, progress_percent, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Issues List
- `search` - Search by title or description
- `application_id` - Filter by application
- `severity` - Filter by severity (critical, high, medium, low)
- `status` - Filter by status (open, in_progress, resolved, closed)
- `sort_by` - Sort field (title, severity, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Runs List
- `application_id` - Filter by application
- `test_type` - Filter by type (unit, integration, load, security, e2e)
- `status` - Filter by status (pending, running, passed, failed)
- `sort_by` - Sort field (test_type, status, coverage_percent, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Model

### Application
- Tracks PHP applications being migrated to Python
- Records source and target frameworks
- Monitors lines of code, database tables, and external API integrations
- Tracks migration status and progress percentage

### Issue
- Links to an application
- Auto-generates issue numbers (ISS-001, ISS-002, etc.)
- Supports severity levels and status tracking
- Can be assigned to team members

### Test Run
- Links to an application
- Supports multiple test types (unit, integration, load, security, e2e)
- Records test counts, coverage percentage, and execution time

## Environment Variables

- `APP_BASE_PATH` - Optional base path for reverse proxy deployments

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`