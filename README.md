# Migration Tracker API

API for tracking Angular-to-React migration progress, managing migration tasks, team members, and monitoring quality metrics.

## Features

- **Migration Tasks**: Track migration tasks with status, priority, phase, and assignment
- **Team Members**: Manage team members with roles and FTE allocation
- **Quality Metrics**: Record and monitor test coverage, bundle size, load time, and Lighthouse scores
- **Dashboard**: Aggregated statistics and summaries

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

### Using Docker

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

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all tasks (with filtering, sorting, pagination)
- `POST /api/v1/migration-tasks` - Create a new task
- `GET /api/v1/migration-tasks/{task_id}` - Get task by ID
- `PUT /api/v1/migration-tasks/{task_id}` - Update a task
- `DELETE /api/v1/migration-tasks/{task_id}` - Delete a task

### Team Members
- `GET /api/v1/team-members` - List all members
- `POST /api/v1/team-members` - Create a new member
- `GET /api/v1/team-members/{member_id}` - Get member by ID
- `PUT /api/v1/team-members/{member_id}` - Update a member
- `DELETE /api/v1/team-members/{member_id}` - Delete a member

### Quality Metrics
- `GET /api/v1/quality-metrics` - List all metrics
- `POST /api/v1/quality-metrics` - Record a new metric
- `GET /api/v1/quality-metrics/{metric_id}` - Get metric by ID
- `DELETE /api/v1/quality-metrics/{metric_id}` - Delete a metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get aggregated dashboard statistics

## Query Parameters

### Migration Tasks
- `search` - Search by task name or component name
- `status` - Filter by status (not_started, in_progress, testing, completed, blocked)
- `phase` - Filter by phase (phase_1, phase_2, phase_3, phase_4)
- `priority` - Filter by priority (critical, high, medium, low)
- `assignee_id` - Filter by assigned team member
- `sort_by` - Sort field (name, status, priority, due_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members
- `search` - Search by name or email
- `role` - Filter by role
- `sort_by` - Sort field (name, role, fte_allocation, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Quality Metrics
- `phase` - Filter by phase
- `metric_type` - Filter by metric type
- `sort_by` - Sort field (recorded_at, phase, metric_type)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`