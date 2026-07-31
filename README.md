# Migration Tracker API

API for tracking Angular-to-React migration progress, modules, and team resources.

## Features

- **Module Management**: Track migration modules with phases, priorities, and progress
- **Team Member Management**: Manage team resources with roles and availability
- **Deployment Tracking**: Schedule and track deployments with rollback support
- **Dashboard Summary**: Get aggregated migration statistics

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

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module by ID
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Team Members
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{member_id}` - Get team member by ID
- `PUT /api/v1/team-members/{member_id}` - Update a team member
- `DELETE /api/v1/team-members/{member_id}` - Delete a team member

### Deployments
- `GET /api/v1/deployments` - List all deployments
- `POST /api/v1/deployments` - Schedule a new deployment
- `GET /api/v1/deployments/{deployment_id}` - Get deployment by ID
- `PUT /api/v1/deployments/{deployment_id}` - Update a deployment
- `DELETE /api/v1/deployments/{deployment_id}` - Cancel a deployment
- `POST /api/v1/deployments/{deployment_id}/rollback` - Trigger rollback

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Query Parameters

### Modules List
- `search` - Search by module name
- `status` - Filter by status (not_started, in_progress, testing, completed, rolled_back)
- `phase` - Filter by phase (foundation, pilot, core, complete)
- `sort_by` - Sort by field (name, priority, start_date, progress_percent)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members List
- `search` - Search by name or email
- `role` - Filter by role
- `availability` - Filter by availability
- `sort_by` - Sort by field (name, role, fte_allocation)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Deployments List
- `module_id` - Filter by module
- `status` - Filter by status
- `environment` - Filter by environment (staging, production)
- `sort_by` - Sort by field (scheduled_at, rollout_percentage, status)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## Data Storage

This API uses in-memory storage. Data persists for the lifetime of the process and is seeded with sample data on startup.

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`