# Migration Tracker API

API for tracking Angular to React migration progress, phases, and tasks.

## Features

- **Phases**: Track migration phases with progress percentages and status
- **Tasks**: Manage individual migration tasks with assignees, priorities, and due dates
- **Risks (RAID Log)**: Track risks, assumptions, issues, and dependencies
- **Dashboard**: Get summary metrics for overall migration progress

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
- `GET /api/v1/phases/{phase_id}` - Get phase details
- `PUT /api/v1/phases/{phase_id}` - Update a phase
- `DELETE /api/v1/phases/{phase_id}` - Delete a phase

### Tasks
- `GET /api/v1/tasks` - List tasks (with filtering and pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Risks (RAID Log)
- `GET /api/v1/risks` - List risks (with filtering and pagination)
- `POST /api/v1/risks` - Create a new risk entry
- `GET /api/v1/risks/{risk_id}` - Get risk details
- `PUT /api/v1/risks/{risk_id}` - Update a risk
- `DELETE /api/v1/risks/{risk_id}` - Delete a risk

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary metrics

## Query Parameters

### Tasks Filtering
- `phase_id` - Filter by phase UUID
- `status` - Filter by status (todo, in_progress, review, completed, blocked)
- `priority` - Filter by priority (low, medium, high, critical)
- `assignee` - Filter by assignee name
- `search` - Search in title and description
- `sort_by` - Sort field (title, priority, status, due_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Risks Filtering
- `type` - Filter by type (risk, assumption, issue, dependency)
- `severity` - Filter by severity (low, medium, high, critical)
- `status` - Filter by status (open, mitigated, closed, accepted)
- `search` - Search in title and description
- `sort_by` - Sort field (title, severity, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Storage

This application uses in-memory storage. Data persists only for the lifetime of the process. Sample data is automatically seeded on startup.

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`