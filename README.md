# Migration QA Tracker API

API for managing Angular to React migration tasks and QA testing workflows.

## Features

- **Modules**: Track migration modules with status, priority, and file paths
- **Test Cases**: Manage QA test cases linked to modules
- **Defects**: Track bugs and issues with severity and assignment
- **Dashboard**: View aggregated statistics across all entities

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

### Docker Deployment

1. Build the image:
```bash
docker build -t migration-qa-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-qa-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module by ID
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Test Cases
- `GET /api/v1/test-cases` - List all test cases
- `POST /api/v1/test-cases` - Create a new test case
- `GET /api/v1/test-cases/{test_case_id}` - Get test case by ID
- `PUT /api/v1/test-cases/{test_case_id}` - Update a test case
- `DELETE /api/v1/test-cases/{test_case_id}` - Delete a test case

### Defects
- `GET /api/v1/defects` - List all defects
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{defect_id}` - Get defect by ID
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated statistics

## Query Parameters

### List Endpoints

| Parameter | Type | Description |
|-----------|------|-------------|
| search | string | Search by name/title |
| status | string | Filter by status |
| priority | string | Filter by priority (modules) |
| severity | string | Filter by severity (defects) |
| module_id | uuid | Filter by module (test cases, defects) |
| test_type | string | Filter by test type (test cases) |
| sort_by | string | Field to sort by |
| order | string | Sort order: asc/desc |
| page | integer | Page number (default: 1) |
| page_size | integer | Items per page (default: 20, max: 100) |

## Data Model

### Module Statuses
- pending
- in_progress
- migrated
- verified

### Module/Defect Priorities/Severities
- low
- medium
- high
- critical

### Test Case Types
- regression
- smoke
- integration
- e2e

### Test Case Statuses
- draft
- active
- deprecated

### Defect Statuses
- open
- in_progress
- resolved
- closed

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for routes | (empty) |

## API Documentation

Interactive API documentation available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`