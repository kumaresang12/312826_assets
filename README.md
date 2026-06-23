# Code Migration Tracker API

API for tracking Java to Python code migration projects, managing migration tasks, and monitoring test execution results.

## Features

- **Project Management**: Create, update, and track migration projects
- **Task Tracking**: Manage individual file migration tasks with priorities and status
- **Test Monitoring**: Record and analyze test execution results
- **Statistics**: View aggregated project statistics including pass rates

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
docker build -t code-migration-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 code-migration-tracker
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Projects
- `GET /api/v1/projects` - List all projects (with filtering, sorting, pagination)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project
- `GET /api/v1/projects/{project_id}/stats` - Get project statistics

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all tasks (with filtering, sorting, pagination)
- `POST /api/v1/migration-tasks` - Create a new task
- `GET /api/v1/migration-tasks/{task_id}` - Get task details
- `PUT /api/v1/migration-tasks/{task_id}` - Update a task
- `DELETE /api/v1/migration-tasks/{task_id}` - Delete a task

### Test Runs
- `GET /api/v1/test-runs` - List all test runs (with filtering, sorting, pagination)
- `POST /api/v1/test-runs` - Create a new test run
- `GET /api/v1/test-runs/{test_run_id}` - Get test run details
- `DELETE /api/v1/test-runs/{test_run_id}` - Delete a test run

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Project
- Tracks migration projects from Java Spring Boot to Python
- Includes source/target repositories, status, and target dates
- Automatically calculates progress percentage based on completed tasks

### Migration Task
- Individual file migration tracking
- Supports priorities (low, medium, high, critical)
- Status workflow: pending → in_progress → code_review → testing → completed
- Links to parent project

### Test Run
- Records test execution results for migration tasks
- Supports unit, integration, and regression test types
- Tracks pass/fail counts and duration