# Migration Tracker API

API for tracking Angular to React migration projects, managing applications, migration tasks, and test results.

## Features

- **Applications**: Track applications being migrated with status, progress, and performance metrics
- **Tasks**: Manage migration tasks with priorities, assignments, and due dates
- **Test Results**: Record and analyze test results across different test types
- **Dashboard**: Get summary statistics for migration progress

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
- `GET /api/v1/health` - Service health check

### Applications
- `GET /api/v1/applications` - List all applications
- `POST /api/v1/applications` - Create a new application
- `GET /api/v1/applications/{id}` - Get application details
- `PUT /api/v1/applications/{id}` - Update an application
- `DELETE /api/v1/applications/{id}` - Delete an application

### Tasks
- `GET /api/v1/tasks` - List all tasks
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update a task
- `DELETE /api/v1/tasks/{id}` - Delete a task

### Test Results
- `GET /api/v1/test-results` - List all test results
- `POST /api/v1/test-results` - Record a new test result
- `GET /api/v1/test-results/{id}` - Get test result details
- `DELETE /api/v1/test-results/{id}` - Delete a test result

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Query Parameters

### Applications List
- `search` - Search by application name
- `status` - Filter by status (not_started, in_progress, testing, deployed, completed)
- `wave` - Filter by migration wave (1-5)
- `sort_by` - Sort field (name, status, wave, progress, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

### Tasks List
- `search` - Search by task title
- `application_id` - Filter by application
- `status` - Filter by status (pending, in_progress, blocked, completed, cancelled)
- `priority` - Filter by priority (low, medium, high, critical)
- `assignee` - Filter by assignee name
- `sort_by` - Sort field (title, status, priority, due_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

### Test Results List
- `application_id` - Filter by application
- `test_type` - Filter by type (unit, integration, e2e, performance, accessibility)
- `status` - Filter by status (passed, failed, skipped)
- `sort_by` - Sort field (test_type, status, coverage, executed_at, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

## Data Model

### Application Status Values
- `not_started` - Migration not yet begun
- `in_progress` - Actively being migrated
- `testing` - In testing phase
- `deployed` - Deployed to production
- `completed` - Migration fully complete

### Task Status Values
- `pending` - Not started
- `in_progress` - Actively being worked on
- `blocked` - Blocked by dependencies
- `completed` - Done
- `cancelled` - No longer needed

### Task Priority Values
- `low` - Low priority
- `medium` - Normal priority
- `high` - High priority
- `critical` - Critical priority

### Test Types
- `unit` - Unit tests
- `integration` - Integration tests
- `e2e` - End-to-end tests
- `performance` - Performance tests
- `accessibility` - Accessibility tests