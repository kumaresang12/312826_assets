# Migration Tracker API

API for tracking Angular to React migration projects, managing application waves, and monitoring defects during hypercare.

## Features

- **Application Management**: Track applications being migrated from Angular to React
- **Wave Planning**: Organize migrations into waves (1-10)
- **Defect Tracking**: Log and monitor defects found during migration and hypercare
- **Test Case Management**: Create and track test cases for migrated applications
- **Dashboard Summary**: Get aggregated statistics across all tracked items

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
- `GET /api/v1/health` - Service health status

### Applications
- `GET /api/v1/applications` - List all applications (with filtering, sorting, pagination)
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application

### Defects
- `GET /api/v1/defects` - List all defects (with filtering, sorting, pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect details
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Test Cases
- `GET /api/v1/test-cases` - List all test cases (with filtering, sorting, pagination)
- `POST /api/v1/test-cases` - Create a new test case
- `GET /api/v1/test-cases/{id}` - Get test case details
- `PUT /api/v1/test-cases/{id}` - Update a test case
- `DELETE /api/v1/test-cases/{id}` - Delete a test case

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated statistics

## Query Parameters

### List Endpoints

| Parameter | Description |
|-----------|-------------|
| `search` | Search by name/title (case-insensitive) |
| `status` | Filter by status |
| `severity` | Filter by severity (defects only) |
| `wave` | Filter by wave number (applications only) |
| `application_id` | Filter by application (defects/test cases) |
| `result` | Filter by result (test cases only) |
| `sort_by` | Sort field |
| `order` | Sort order (asc/desc) |
| `page` | Page number (default: 1) |
| `page_size` | Items per page (default: 20, max: 100) |

## Status Values

### Application Status
- `pending` - Not yet started
- `in_progress` - Migration in progress
- `testing` - In testing phase
- `completed` - Migration completed
- `warranty` - In warranty/hypercare period

### Defect Severity
- `critical` - Critical issue
- `high` - High priority
- `medium` - Medium priority
- `low` - Low priority

### Defect Status
- `open` - Newly reported
- `in_progress` - Being worked on
- `resolved` - Fixed, awaiting verification
- `closed` - Verified and closed

### Test Case Result
- `pending` - Not yet executed
- `passed` - Test passed
- `failed` - Test failed
- `skipped` - Test skipped

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`