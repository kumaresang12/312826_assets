# Migration Tracker API

API for tracking Angular-to-React migration progress, modules, and compliance audits.

## Features

- Track migration modules with wave-based planning (0-4)
- Monitor progress and traffic rollout percentages
- Manage compliance audits (security scans, performance tests, code reviews)
- Track migration tasks with priorities and due dates
- Dashboard statistics for overall migration progress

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

3. Access the API at http://localhost:8000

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

### Health
- `GET /api/v1/health` - Health check

### Modules
- `GET /api/v1/modules` - List all modules (with search, filter, sort, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module by ID
- `PUT /api/v1/modules/{module_id}` - Update module
- `DELETE /api/v1/modules/{module_id}` - Delete module (cascades to audits/tasks)

### Audits
- `GET /api/v1/audits` - List all audits (with filter, sort, pagination)
- `POST /api/v1/audits` - Create a new audit
- `GET /api/v1/audits/{audit_id}` - Get audit by ID
- `PUT /api/v1/audits/{audit_id}` - Update audit
- `DELETE /api/v1/audits/{audit_id}` - Delete audit

### Tasks
- `GET /api/v1/tasks` - List all tasks (with search, filter, sort, pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update task
- `DELETE /api/v1/tasks/{task_id}` - Delete task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated statistics

## Query Parameters

### Modules List
- `search` - Search by module name
- `wave` - Filter by wave (0-4)
- `status` - Filter by status (not_started, in_progress, testing, deployed, deprecated)
- `sort_by` - Sort field (name, wave, status, progress_percent, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Audits List
- `module_id` - Filter by module
- `audit_type` - Filter by type (security_scan, performance_test, compliance_check, code_review)
- `result` - Filter by result (passed, failed, pending)
- `sort_by` - Sort field (audit_date, audit_type, result, created_at)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

### Tasks List
- `module_id` - Filter by module
- `search` - Search by title
- `priority` - Filter by priority (low, medium, high, critical)
- `status` - Filter by status (todo, in_progress, blocked, done)
- `sort_by` - Sort field (title, priority, status, due_date, created_at)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

## Data Model

### Module
- Represents a feature/component being migrated
- Wave indicates migration phase (0=Foundation, 1-4=Progressive rollout)
- Track progress_percent and traffic_percent for gradual rollout

### Audit
- Compliance checks linked to modules
- Types: security_scan, performance_test, compliance_check, code_review
- Results: passed, failed, pending

### Task
- Individual work items linked to modules
- Priority levels: low, medium, high, critical
- Status tracking with overdue detection

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes