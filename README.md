# C++ Migration Tracker API

API for tracking C to C++ migration progress, module status, and quality metrics.

## Features

- Track migration modules with status, progress, and quality metrics
- Record quality checks (compilation, test coverage, memory leak, smart pointer adoption, regression)
- Manage migration issues with severity levels and status tracking
- Dashboard with aggregated metrics and statistics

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

The API will be available at `http://localhost:8000`.

### Docker

1. Build the image:
```bash
docker build -t cpp-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 cpp-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module by ID
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Quality Checks
- `GET /api/v1/quality-checks` - List quality checks
- `POST /api/v1/quality-checks` - Record a quality check
- `GET /api/v1/quality-checks/{check_id}` - Get quality check by ID
- `DELETE /api/v1/quality-checks/{check_id}` - Delete a quality check

### Issues
- `GET /api/v1/issues` - List migration issues
- `POST /api/v1/issues` - Create an issue
- `GET /api/v1/issues/{issue_id}` - Get issue by ID
- `PUT /api/v1/issues/{issue_id}` - Update an issue
- `DELETE /api/v1/issues/{issue_id}` - Delete an issue

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated migration metrics

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Module
- Tracks C modules being migrated to C++
- Fields: name, description, wave (1-4), complexity, lines of code, status, progress, adoption metrics

### Quality Check
- Records quality gate results for modules
- Types: compilation, test_coverage, memory_leak, smart_pointer, regression

### Issue
- Tracks migration issues and regressions
- Severity levels: critical, major, minor
- Types: regression, wrapper_issue, memory_leak, compilation, other

## Sample Data

The application seeds sample data on startup for demonstration purposes, including:
- 5 sample modules across different waves and complexity levels
- 5 quality check records
- 4 migration issues