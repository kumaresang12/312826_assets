# Migration Tracker API

API for tracking Angular to React module migration progress, managing modules, and monitoring migration tasks.

## Features

- **Module Management**: Track migration status, complexity, and progress for each module
- **Task Tracking**: Create and manage migration tasks with priorities and due dates
- **Quality Checks**: Record test results, coverage metrics, and quality gate status
- **Dashboard Statistics**: View aggregated migration progress and metrics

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
docker build -t migration-tracker .
```

2. Run the container:
```bash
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

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Quality Checks
- `GET /api/v1/quality-checks` - List quality check results
- `POST /api/v1/quality-checks` - Record a quality check result
- `DELETE /api/v1/quality-checks/{check_id}` - Delete a quality check

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Module
- Tracks individual Angular modules being migrated to React
- Status: pending, in_progress, completed, blocked
- Framework: angular, react, hybrid
- Complexity: low, medium, high

### Task
- Individual migration work items linked to modules
- Priority: low, medium, high, critical
- Status: todo, in_progress, review, done
- Automatic overdue detection

### Quality Check
- Test results and quality metrics for modules
- Types: unit_test, integration_test, e2e_test, performance, accessibility
- Tracks coverage percentage and custom metrics

## Sample Data

The API comes pre-seeded with sample data including:
- 5 modules at various migration stages
- 5 tasks with different priorities and due dates
- 8 quality check records

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |