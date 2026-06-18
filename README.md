# Migration Tracker API

API for tracking Angular to React application migrations, managing migration waves, and monitoring issues during the migration process.

## Features

- **Application Management**: Track applications being migrated with status, priority, and completion percentage
- **Migration Waves**: Organize applications into migration waves with scheduled timelines
- **Issue Tracking**: Log and track defects discovered during migration
- **Dashboard Statistics**: Get aggregated statistics for monitoring progress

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

### Using Docker

1. Build the image:
```bash
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Documentation

Once the server is running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Applications
- `GET /api/v1/applications` - List all applications (with filtering, sorting, pagination)
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application

### Waves
- `GET /api/v1/waves` - List all migration waves
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{id}` - Get wave details
- `PUT /api/v1/waves/{id}` - Update a wave
- `DELETE /api/v1/waves/{id}` - Delete a wave

### Issues
- `GET /api/v1/issues` - List all issues
- `POST /api/v1/issues` - Create a new issue
- `GET /api/v1/issues/{id}` - Get issue details
- `PUT /api/v1/issues/{id}` - Update an issue
- `DELETE /api/v1/issues/{id}` - Delete an issue

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

Most list endpoints support:
- `search` - Text search
- `sort_by` - Field to sort by
- `order` - Sort order (`asc` or `desc`)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

Additional filters vary by endpoint (e.g., `status`, `priority`, `wave_id`).

## Data Model

### Application
- Tracks individual applications being migrated
- Fields: name, description, priority, status, wave assignment, target date, owner, completion percentage

### Wave
- Groups applications into migration phases
- Fields: name, description, start/end dates, status

### Issue
- Tracks defects and problems discovered during migration
- Fields: title, description, application reference, severity, status, assignee, resolution notes

## Environment Variables

- `APP_BASE_PATH` - Optional base path for deployment behind a reverse proxy