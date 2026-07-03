# Migration Tracker API

API for tracking Angular to React component migration progress.

## Features

- Track components being migrated from Angular to React
- Manage developers assigned to migration tasks
- Add notes and track issues during migration
- Dashboard with migration statistics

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

3. Access the API at `http://localhost:8000`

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
- `GET /api/v1/health` - Service health status

### Components
- `GET /api/v1/components` - List components with filtering and pagination
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Developers
- `GET /api/v1/developers` - List developers
- `POST /api/v1/developers` - Create a new developer
- `GET /api/v1/developers/{id}` - Get developer by ID
- `PUT /api/v1/developers/{id}` - Update a developer
- `DELETE /api/v1/developers/{id}` - Delete a developer

### Migration Notes
- `GET /api/v1/migration-notes` - List migration notes
- `POST /api/v1/migration-notes` - Create a new note
- `DELETE /api/v1/migration-notes/{id}` - Delete a note

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics

## Query Parameters

### Components List
- `search` - Search by component name
- `status` - Filter by status (pending, in_progress, completed, blocked)
- `component_type` - Filter by type (page, feature, shared, layout)
- `priority` - Filter by priority (low, medium, high, critical)
- `assigned_to` - Filter by assigned developer ID
- `sort_by` - Sort field (name, status, priority, created_at, estimated_hours)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Developers List
- `search` - Search by name or email
- `is_active` - Filter by active status
- `sort_by` - Sort field (name, email, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Migration Notes List
- `component_id` - Filter by component
- `note_type` - Filter by type (issue, decision, todo, info)
- `sort_by` - Sort field (created_at, note_type)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional, for reverse proxy deployments)

## API Documentation

Access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`