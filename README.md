# Migration Tracker API

API for tracking Angular to React migration project phases, modules, and team members.

## Features

- **Modules**: Track migration modules with phases, status, risk levels, and progress
- **Team Members**: Manage team with roles, availability, skills, and React proficiency
- **Risks**: Track and manage migration risks with severity, probability, and impact
- **Dashboard**: Get summary statistics for the migration project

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

### Health Check
- `GET /api/v1/health` - Check service health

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

### Risks
- `GET /api/v1/risks` - List all risks
- `POST /api/v1/risks` - Create a new risk
- `GET /api/v1/risks/{risk_id}` - Get risk by ID
- `PUT /api/v1/risks/{risk_id}` - Update a risk
- `DELETE /api/v1/risks/{risk_id}` - Delete a risk

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## Query Parameters

### Modules
- `search` - Search by module name
- `status` - Filter by status (not_started, in_progress, testing, completed, blocked)
- `phase` - Filter by phase (phase_1, phase_2, phase_3, phase_4)
- `risk_level` - Filter by risk level (low, medium, high)
- `sort_by` - Sort field (name, status, phase, progress_percent, target_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members
- `search` - Search by name or email
- `role` - Filter by role (engineer, senior_engineer, tech_lead, contractor, architect)
- `availability` - Filter by availability (available, partially_available, unavailable)
- `sort_by` - Sort field (name, role, availability, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Risks
- `search` - Search by title or description
- `severity` - Filter by severity (low, medium, high, critical)
- `status` - Filter by status (identified, mitigating, resolved, accepted)
- `sort_by` - Sort field (title, severity, status, probability, impact, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Storage

This application uses an in-memory data store. Data is seeded on startup with sample modules, team members, and risks. Data will be reset when the application restarts.

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`