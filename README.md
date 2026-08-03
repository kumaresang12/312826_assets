# Migration Tracker API

API for tracking Angular to React migration project progress, components, and team assignments.

## Features

- Track migration components with status, phase, and priority
- Manage team members and their assignments
- Log and track migration issues
- Dashboard with summary statistics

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
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Components
- `GET /api/v1/components` - List components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create a component
- `GET /api/v1/components/{id}` - Get a component
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Team Members
- `GET /api/v1/team-members` - List team members
- `POST /api/v1/team-members` - Create a team member
- `GET /api/v1/team-members/{id}` - Get a team member
- `PUT /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Delete a team member

### Issues
- `GET /api/v1/issues` - List issues
- `POST /api/v1/issues` - Create an issue
- `GET /api/v1/issues/{id}` - Get an issue
- `PUT /api/v1/issues/{id}` - Update an issue
- `DELETE /api/v1/issues/{id}` - Delete an issue

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Query Parameters

### Components
- `search` - Search by name or description
- `status` - Filter by status (pending, in_progress, testing, completed, blocked)
- `phase` - Filter by phase (0-4)
- `priority` - Filter by priority (critical, high, medium, low)
- `assigned_to` - Filter by assigned team member UUID
- `sort_by` - Sort field (name, status, phase, priority, created_at, due_date)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members
- `search` - Search by name or email
- `role` - Filter by role
- `sort_by` - Sort field (name, role, allocation_percentage, created_at)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

### Issues
- `search` - Search by title or description
- `severity` - Filter by severity (p0, p1, p2, p3)
- `status` - Filter by status (open, investigating, resolved, closed)
- `component_id` - Filter by related component
- `assigned_to` - Filter by assigned team member
- `sort_by` - Sort field (title, severity, status, created_at)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes

## Data Storage

This application uses in-memory storage. Data will be reset when the server restarts. Sample data is automatically seeded on startup.