# Migration Tracker API

API for tracking Angular to React migration projects, including applications, migration waves, and defects.

## Features

- **Wave Management**: Create and manage migration waves with start/end dates and status tracking
- **Application Tracking**: Track individual applications through the migration process with priority, status, and completion percentage
- **Defect Management**: Log and track defects discovered during migration with severity and resolution tracking
- **Dashboard Statistics**: Get aggregated statistics for overall migration progress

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
docker build -t migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Waves
- `GET /api/v1/waves` - List all migration waves (paginated, filterable)
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{wave_id}` - Get wave details
- `PUT /api/v1/waves/{wave_id}` - Update a wave
- `DELETE /api/v1/waves/{wave_id}` - Delete a wave

### Applications
- `GET /api/v1/applications` - List all applications (paginated, filterable)
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{application_id}` - Get application details
- `PUT /api/v1/applications/{application_id}` - Update an application
- `DELETE /api/v1/applications/{application_id}` - Delete an application

### Defects
- `GET /api/v1/defects` - List all defects (paginated, filterable)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{defect_id}` - Get defect details
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated migration statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Query Parameters

### List Endpoints Support:
- `search` - Text search on name/title fields
- `status` - Filter by status
- `priority` - Filter by priority (applications)
- `severity` - Filter by severity (defects)
- `wave_id` - Filter by wave (applications)
- `application_id` - Filter by application (defects)
- `sort_by` - Sort field
- `order` - Sort order (asc/desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample seed data is automatically loaded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path for deployment behind a reverse proxy