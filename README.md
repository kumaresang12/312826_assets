# Migration Tracker API

API for tracking Angular to React migration progress, team members, and milestones.

## Features

- **Phases**: Track migration phases with status, progress, and budget
- **Milestones**: Manage milestones within phases with priorities and assignments
- **Team Members**: Manage team members with roles and certification tracking
- **Dashboard**: Get summary statistics for the entire migration project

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
- `GET /api/v1/health` - Service health status

### Phases
- `GET /api/v1/phases` - List all phases (filter by status, sort by name/start_date/progress_percent/budget)
- `POST /api/v1/phases` - Create a new phase
- `GET /api/v1/phases/{phase_id}` - Get phase details
- `PUT /api/v1/phases/{phase_id}` - Update a phase
- `DELETE /api/v1/phases/{phase_id}` - Delete a phase (cascades to milestones)

### Milestones
- `GET /api/v1/milestones` - List milestones (filter by phase_id/status/priority, search, paginated)
- `POST /api/v1/milestones` - Create a new milestone
- `GET /api/v1/milestones/{milestone_id}` - Get milestone details
- `PUT /api/v1/milestones/{milestone_id}` - Update a milestone
- `DELETE /api/v1/milestones/{milestone_id}` - Delete a milestone

### Team Members
- `GET /api/v1/team-members` - List team members (filter by role/certification_status, search, paginated)
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{team_member_id}` - Get team member details
- `PUT /api/v1/team-members/{team_member_id}` - Update a team member
- `DELETE /api/v1/team-members/{team_member_id}` - Delete a team member

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This API uses in-memory storage. Data persists for the lifetime of the process and is seeded with sample data on startup.