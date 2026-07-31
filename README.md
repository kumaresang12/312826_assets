# Migration Tracker API

API for tracking Angular to React migration projects, managing applications, testing phases, and defects.

## Features

- **Application Management**: Track migration progress for multiple applications across different waves
- **Defect Tracking**: Log and manage defects found during migration testing
- **Test Case Management**: Create and execute test cases with results tracking
- **Dashboard**: View summary statistics across all entities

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
- `GET /api/v1/applications` - List applications (with filtering and pagination)
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application

### Defects
- `GET /api/v1/defects` - List defects (with filtering and pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect details
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Test Cases
- `GET /api/v1/test-cases` - List test cases (with filtering and pagination)
- `POST /api/v1/test-cases` - Create a new test case
- `GET /api/v1/test-cases/{id}` - Get test case details
- `PUT /api/v1/test-cases/{id}` - Update a test case
- `DELETE /api/v1/test-cases/{id}` - Delete a test case

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## Query Parameters

### Filtering
- `search` - Text search on name/title fields
- `wave` - Filter by migration wave (wave_1, wave_2, wave_3)
- `status` - Filter by status
- `severity` - Filter defects by severity
- `test_type` - Filter test cases by type
- `result` - Filter test cases by result
- `application_id` - Filter by associated application

### Sorting
- `sort_by` - Field to sort by (default: created_at)
- `order` - Sort order: asc or desc (default: desc)

### Pagination
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)