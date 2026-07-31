# Migration Tracker API

API for tracking Angular-to-React migration progress, components, and phases.

## Features

- **Phases**: Manage migration phases with targets and timelines
- **Components**: Track individual component migration status and complexity
- **Defects**: Log and track defects found during migration
- **Dashboard**: View aggregated statistics and progress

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

3. Access the API at `http://localhost:8000/api/v1`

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

### Phases
- `GET /api/v1/phases` - List all phases
- `POST /api/v1/phases` - Create a new phase
- `GET /api/v1/phases/{phase_id}` - Get phase by ID
- `PUT /api/v1/phases/{phase_id}` - Update a phase
- `DELETE /api/v1/phases/{phase_id}` - Delete a phase

### Components
- `GET /api/v1/components` - List components (with pagination, filtering, sorting)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get component by ID
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Defects
- `GET /api/v1/defects` - List defects (with pagination, filtering, sorting)
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{defect_id}` - Get defect by ID
- `PUT /api/v1/defects/{defect_id}` - Update a defect
- `DELETE /api/v1/defects/{defect_id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated statistics

## Query Parameters

### Components List
- `search` - Search by name
- `phase_id` - Filter by phase
- `status` - Filter by status (pending, in_progress, testing, completed)
- `complexity` - Filter by complexity (low, medium, high)
- `sort_by` - Sort field (name, status, complexity, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Defects List
- `search` - Search by title
- `component_id` - Filter by component
- `severity` - Filter by severity (p0, p1, p2, p3)
- `status` - Filter by status (open, in_progress, resolved, closed)
- `sort_by` - Sort field (defect_number, severity, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Storage

This application uses in-memory storage. Data is seeded on startup and will reset when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Optional base path for reverse proxy deployments