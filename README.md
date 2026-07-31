# Migration Tracker API

API for tracking Angular to React migration progress, routes, and team training.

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
- `GET /api/v1/health` - Service health check

### Routes
- `GET /api/v1/routes` - List all migration routes (supports filtering, sorting, pagination)
- `POST /api/v1/routes` - Create a new migration route
- `GET /api/v1/routes/stats` - Get migration route statistics
- `GET /api/v1/routes/{route_id}` - Get a specific route
- `PUT /api/v1/routes/{route_id}` - Update a route
- `DELETE /api/v1/routes/{route_id}` - Delete a route

### Team Members
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/stats` - Get team training statistics
- `GET /api/v1/team-members/{member_id}` - Get a specific team member
- `PUT /api/v1/team-members/{member_id}` - Update a team member
- `DELETE /api/v1/team-members/{member_id}` - Delete a team member

### Incidents
- `GET /api/v1/incidents` - List all incidents
- `POST /api/v1/incidents` - Create a new incident
- `GET /api/v1/incidents/{incident_id}` - Get a specific incident
- `PUT /api/v1/incidents/{incident_id}` - Update an incident
- `DELETE /api/v1/incidents/{incident_id}` - Delete an incident

### Dashboard
- `GET /api/v1/dashboard/summary` - Get overall migration dashboard summary

## Query Parameters

### Routes List
- `search` - Search by route path or name
- `wave` - Filter by wave (wave_0, wave_1, wave_2, wave_3)
- `status` - Filter by status (pending, in_progress, testing, deployed, rolled_back)
- `complexity` - Filter by complexity (low, medium, high)
- `sort_by` - Sort field (route_path, wave, status, complexity, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members List
- `search` - Search by name or email
- `role` - Filter by role (developer, qa, devops, consultant)
- `proficiency_level` - Filter by proficiency (beginner, intermediate, advanced, expert)
- `sort_by` - Sort field (name, role, training_hours_completed, proficiency_level, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Incidents List
- `search` - Search by title or description
- `severity` - Filter by severity (p0, p1, p2, p3)
- `status` - Filter by status (open, investigating, resolved, closed)
- `route_id` - Filter by related route
- `sort_by` - Sort field (title, severity, status, occurred_at, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## Data Model

### Route
Tracks individual routes being migrated from Angular to React.

### TeamMember
Tracks team members involved in the migration and their React training progress.

### Incident
Tracks issues and incidents related to the migration process.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/app`)

## API Documentation

Interactive API documentation available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`