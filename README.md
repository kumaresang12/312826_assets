# Migration Tracker API

API for tracking Angular-to-React migration tasks, team assignments, and progress metrics.

## Quick Start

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

The API will be available at `http://localhost:8000`.

### Docker

Build and run with Docker:

```bash
docker build -t migration-tracker .
docker run -p 8000:8000 migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Tasks
- `GET /api/v1/tasks` - List all migration tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get a single task
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Team Members
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Add a new team member
- `GET /api/v1/team-members/{member_id}` - Get a single team member
- `PUT /api/v1/team-members/{member_id}` - Update a team member
- `DELETE /api/v1/team-members/{member_id}` - Remove a team member

### Issues
- `GET /api/v1/issues` - List all issues and blockers
- `POST /api/v1/issues` - Create a new issue
- `GET /api/v1/issues/{issue_id}` - Get a single issue
- `PUT /api/v1/issues/{issue_id}` - Update an issue
- `DELETE /api/v1/issues/{issue_id}` - Delete an issue

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Tasks List
- `search` - Search by title or description
- `status` - Filter by status (not_started, in_progress, blocked, completed)
- `priority` - Filter by priority (P0, P1, P2, P3)
- `phase` - Filter by phase (core_migration, feature_completion, cutover, stabilization)
- `assignee_id` - Filter by assignee
- `sort_by` - Sort field (title, priority, status, due_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members List
- `search` - Search by name or email
- `role` - Filter by role (react_champion, senior_dev, mid_dev, learner)
- `is_active` - Filter by active status
- `sort_by` - Sort field (name, role, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Issues List
- `search` - Search by title or description
- `severity` - Filter by severity (low, medium, high, critical)
- `status` - Filter by status (open, investigating, resolved, closed)
- `task_id` - Filter by related task
- `sort_by` - Sort field (title, severity, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample seed data is automatically loaded on startup.