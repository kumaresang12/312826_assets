# Migration Tracker API

API for tracking Angular-to-React migration project components, tasks, and metrics.

## Features

- **Components**: Track migration components with phases, complexity, status, and progress
- **Tasks**: Manage migration tasks associated with components
- **Metrics**: Record performance metrics (page load, bundle size, lighthouse scores, test coverage)
- **Dashboard**: Get aggregated summary of migration progress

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
- `GET /api/v1/health` - Service health check

### Components
- `GET /api/v1/components` - List all components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{component_id}` - Get component by ID
- `PUT /api/v1/components/{component_id}` - Update a component
- `DELETE /api/v1/components/{component_id}` - Delete a component

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Metrics
- `GET /api/v1/metrics` - List all metrics (with filtering, sorting, pagination)
- `POST /api/v1/metrics` - Record a new metric
- `GET /api/v1/metrics/{metric_id}` - Get metric by ID
- `DELETE /api/v1/metrics/{metric_id}` - Delete a metric

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary

## Query Parameters

### Components
- `search` - Search by name
- `status` - Filter by status (pending, in_progress, completed, blocked)
- `phase` - Filter by phase (phase_1, phase_2, phase_3, phase_4)
- `complexity` - Filter by complexity (low, medium, high)
- `sort_by` - Sort field (name, created_at, priority, progress)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Tasks
- `search` - Search by title
- `component_id` - Filter by component
- `status` - Filter by status (todo, in_progress, review, done)
- `priority` - Filter by priority (low, medium, high, critical)
- `assignee` - Filter by assignee
- `sort_by` - Sort field (title, created_at, due_date, priority)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Metrics
- `metric_type` - Filter by type (page_load, bundle_size, lighthouse, test_coverage)
- `environment` - Filter by environment (development, staging, production)
- `sort_by` - Sort field (recorded_at, metric_type, value)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## Data Models

### Component
- `id` - UUID (auto-generated)
- `name` - Component name (required)
- `description` - Detailed description
- `phase` - Migration phase (phase_1, phase_2, phase_3, phase_4)
- `complexity` - Complexity level (low, medium, high)
- `status` - Current status (pending, in_progress, completed, blocked)
- `progress` - Completion percentage (0-100)
- `priority` - Priority level (1-5)
- `estimated_hours` - Estimated hours for migration
- `angular_path` - Original Angular file path
- `react_path` - Target React file path
- `owner` - Component owner

### Task
- `id` - UUID (auto-generated)
- `task_number` - Auto-generated task number (TASK-001, etc.)
- `title` - Task title (required)
- `description` - Detailed description
- `component_id` - Associated component UUID (required)
- `status` - Task status (todo, in_progress, review, done)
- `priority` - Priority level (low, medium, high, critical)
- `assignee` - Assigned team member
- `estimated_hours` - Estimated hours
- `due_date` - Due date
- `tags` - Array of tags (max 10)

### Metric
- `id` - UUID (auto-generated)
- `metric_type` - Type of metric (page_load, bundle_size, lighthouse, test_coverage)
- `value` - Metric value
- `unit` - Unit of measurement
- `environment` - Environment (development, staging, production)
- `target_value` - Target value for comparison
- `notes` - Additional notes
- `recorded_at` - Timestamp when metric was recorded

## Interactive Documentation

Once the server is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`