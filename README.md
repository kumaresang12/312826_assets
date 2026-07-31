# Migration Tracker API

API for tracking Angular to React migration progress, components, and test coverage.

## Features

- **Components**: Track Angular components being migrated to React with status, wave assignments, and complexity ratings
- **Test Suites**: Monitor test coverage and results for migrated components
- **Defects**: Log and track issues found during migration
- **Dashboard**: View aggregate statistics on migration progress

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

### Components
- `GET /api/v1/components` - List components with filtering and pagination
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Test Suites
- `GET /api/v1/test-suites` - List test suites with filtering and pagination
- `POST /api/v1/test-suites` - Create a new test suite
- `GET /api/v1/test-suites/{id}` - Get test suite by ID
- `PUT /api/v1/test-suites/{id}` - Update a test suite
- `DELETE /api/v1/test-suites/{id}` - Delete a test suite

### Defects
- `GET /api/v1/defects` - List defects with filtering and pagination
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect by ID
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics

## Query Parameters

### Components
- `search` - Search by component name
- `status` - Filter by status (pending, in_progress, migrated, verified)
- `module` - Filter by module (feature, shared, core, routing, pipes)
- `wave` - Filter by migration wave (1, 2, 3)
- `sort_by` - Sort field (name, status, module, wave, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Suites
- `search` - Search by suite name
- `type` - Filter by type (unit, integration, e2e)
- `status` - Filter by status (pending, passing, failing, skipped)
- `component_id` - Filter by component UUID
- `sort_by` - Sort field (name, type, status, coverage_percent, created_at)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

### Defects
- `search` - Search by title or description
- `priority` - Filter by priority (p1, p2, p3, p4)
- `status` - Filter by status (open, in_progress, resolved, closed)
- `component_id` - Filter by component UUID
- `sort_by` - Sort field (title, priority, status, created_at, resolved_at)
- `order` - Sort order (asc, desc)
- `page`, `page_size` - Pagination

## Data Model

### Component
- Tracks Angular components being migrated
- Status: pending → in_progress → migrated → verified
- Assigned to migration waves (1, 2, 3)
- Complexity rating: low, medium, high

### Test Suite
- Tracks test coverage for components
- Types: unit, integration, e2e
- Tracks test count, passed/failed counts, coverage percentage

### Defect
- Tracks bugs found during migration
- Priority levels: p1 (critical) → p4 (low)
- Auto-generates defect numbers (DEF-001, DEF-002, etc.)
- Auto-timestamps resolved_at when status changes to resolved/closed

## Sample Data

The API comes pre-populated with sample data including:
- 5 components across different modules and waves
- 4 test suites with various statuses
- 4 defects with different priorities

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)