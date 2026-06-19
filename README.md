# Migration Tracker API

API for tracking PHP to Jakarta EE migration waves, modules, and test results.

## Features

- **Modules**: Track PHP modules scheduled for migration with status, priority, and estimated hours
- **Waves**: Organize modules into migration waves with start/end dates
- **Defects**: Track defects discovered during migration with severity and assignee
- **Dashboard**: Get aggregated statistics on migration progress

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t migration-tracker .

# Run the container
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{id}` - Get module by ID
- `PUT /api/v1/modules/{id}` - Update a module
- `DELETE /api/v1/modules/{id}` - Delete a module

### Waves
- `GET /api/v1/waves` - List all waves (with filtering, sorting, pagination)
- `POST /api/v1/waves` - Create a new wave
- `GET /api/v1/waves/{id}` - Get wave by ID
- `PUT /api/v1/waves/{id}` - Update a wave
- `DELETE /api/v1/waves/{id}` - Delete a wave

### Defects
- `GET /api/v1/defects` - List all defects (with filtering, sorting, pagination)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect by ID
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

## Query Parameters

### Modules
- `search` - Search by module name
- `status` - Filter by status: pending, in_progress, migrated, failed
- `wave_id` - Filter by wave ID
- `priority` - Filter by priority: low, medium, high, critical
- `sort_by` - Sort field: name, priority, status, created_at
- `order` - Sort order: asc, desc
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Waves
- `search` - Search by wave name
- `status` - Filter by status: planned, active, completed, on_hold
- `sort_by` - Sort field: name, start_date, status, created_at
- `order` - Sort order: asc, desc
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Defects
- `search` - Search by title or description
- `status` - Filter by status: open, in_progress, resolved, closed
- `severity` - Filter by severity: low, medium, high, critical
- `module_id` - Filter by module ID
- `sort_by` - Sort field: title, severity, status, created_at
- `order` - Sort order: asc, desc
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Business Rules

### Module Status Transitions
- pending → in_progress
- in_progress → migrated, failed
- failed → in_progress

### Wave Status Transitions
- planned → active
- active → completed, on_hold
- on_hold → active

### Defect Status Transitions
- open → in_progress
- in_progress → resolved
- resolved → closed, open

### Validation Rules
- Wave end_date must be >= start_date
- Defect resolution_notes required when status changes to resolved
- Module/Wave names must be unique

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`