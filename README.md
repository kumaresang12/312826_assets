# Migration Tracker API

API for tracking Angular to React migration progress, components, and team performance.

## Features

- Track migration components with status, priority, and phase
- Manage incidents related to migration issues
- Monitor team member proficiency and contributions
- Dashboard with migration statistics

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

Or using uvicorn directly:
```bash
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

3. Access the API:
- API docs: http://localhost:8000/docs
- Health check: http://localhost:8000/api/v1/health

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

### Components
- `GET /api/v1/components` - List all components with filtering and pagination
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get a specific component
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Incidents
- `GET /api/v1/incidents` - List all incidents with filtering and pagination
- `POST /api/v1/incidents` - Create a new incident
- `GET /api/v1/incidents/{id}` - Get a specific incident
- `PUT /api/v1/incidents/{id}` - Update an incident
- `DELETE /api/v1/incidents/{id}` - Delete an incident

### Team Members
- `GET /api/v1/team-members` - List all team members with filtering and pagination
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{id}` - Get a specific team member
- `PUT /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Delete a team member

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary statistics

### Health
- `GET /api/v1/health` - Health check endpoint

## Query Parameters

### Components List
- `search` - Search by name or description
- `status` - Filter by status (pending, in_progress, migrated, verified)
- `priority` - Filter by priority (critical, high, medium, low)
- `phase` - Filter by migration phase (2-5)
- `sort_by` - Sort field (name, status, priority, created_at, migrated_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Incidents List
- `search` - Search by title or description
- `severity` - Filter by severity (P1, P2, P3, P4)
- `status` - Filter by status (open, investigating, resolved, closed)
- `component_id` - Filter by related component
- `sort_by` - Sort field (title, severity, status, created_at, resolved_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members List
- `search` - Search by name or email
- `role` - Filter by role (architect, senior_dev, mid_dev, devops, consultant)
- `sort_by` - Sort field (name, role, react_proficiency, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Storage

This API uses in-memory storage for development and testing. Data is seeded with sample records on startup and will be reset when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (default: empty)