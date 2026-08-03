# Migration Tracker API

API for tracking Angular to React migration projects, phases, modules, and team resources.

## Features

- Track migration modules with phases, status, and progress
- Manage team members with skills and allocation
- Track risks associated with migration
- Dashboard summary with aggregated statistics

## Setup

### Local Development

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

Build and run with Docker:
```bash
docker build -t migration-tracker .
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module by ID
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Team Members
- `GET /api/v1/team-members` - List all team members (with filtering, sorting, pagination)
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{member_id}` - Get team member by ID
- `PUT /api/v1/team-members/{member_id}` - Update a team member
- `DELETE /api/v1/team-members/{member_id}` - Delete a team member

### Risks
- `GET /api/v1/risks` - List all risks (with filtering, sorting, pagination)
- `POST /api/v1/risks` - Create a new risk
- `GET /api/v1/risks/{risk_id}` - Get risk by ID
- `PUT /api/v1/risks/{risk_id}` - Update a risk
- `DELETE /api/v1/risks/{risk_id}` - Delete a risk

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary statistics

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Query Parameters

### Modules
- `search` - Search by module name
- `status` - Filter by status (not_started, in_progress, testing, completed, rolled_back)
- `phase` - Filter by phase number (0-4)
- `sort_by` - Sort field (name, status, phase, progress_percent, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members
- `search` - Search by name or email
- `role` - Filter by role
- `skill_level` - Filter by React skill level
- `sort_by` - Sort field (name, role, skill_level, allocation_percent, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Risks
- `search` - Search by title or description
- `severity` - Filter by severity (low, medium, high, critical)
- `status` - Filter by status (identified, mitigating, resolved, accepted)
- `module_id` - Filter by associated module
- `sort_by` - Sort field (title, severity, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page