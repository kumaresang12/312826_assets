# Migration POC Dashboard API

API for managing React to Angular migration proof-of-concept, including feature flags, migration tasks, and shared components.

## Features

- **Feature Flags**: Toggle between React and Angular implementations with rollout percentage control
- **Migration Tasks**: Track component migration progress with priorities and due dates
- **Shared Components**: Registry of framework-agnostic utility libraries
- **Dashboard Stats**: Aggregated statistics for migration progress

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t migration-poc-dashboard .

# Run the container
docker run -p 8000:8000 migration-poc-dashboard
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Feature Flags
- `GET /api/v1/feature-flags` - List all feature flags (with filtering, sorting, pagination)
- `POST /api/v1/feature-flags` - Create a new feature flag
- `GET /api/v1/feature-flags/{flag_id}` - Get a feature flag by ID
- `PUT /api/v1/feature-flags/{flag_id}` - Update a feature flag
- `DELETE /api/v1/feature-flags/{flag_id}` - Delete a feature flag
- `POST /api/v1/feature-flags/{flag_id}/toggle` - Toggle feature flag status

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all migration tasks (with filtering, sorting, pagination)
- `POST /api/v1/migration-tasks` - Create a new migration task
- `GET /api/v1/migration-tasks/{task_id}` - Get a migration task by ID
- `PUT /api/v1/migration-tasks/{task_id}` - Update a migration task
- `DELETE /api/v1/migration-tasks/{task_id}` - Delete a migration task

### Shared Components
- `GET /api/v1/shared-components` - List all shared components (with filtering, sorting, pagination)
- `POST /api/v1/shared-components` - Create a new shared component
- `GET /api/v1/shared-components/{component_id}` - Get a shared component by ID
- `PUT /api/v1/shared-components/{component_id}` - Update a shared component
- `DELETE /api/v1/shared-components/{component_id}` - Delete a shared component

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated dashboard statistics

## Query Parameters

### Feature Flags List
- `search` - Search by name or description
- `status` - Filter by status (enabled, disabled)
- `framework` - Filter by target framework (react, angular, both)
- `sort_by` - Sort field (name, created_at, updated_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Migration Tasks List
- `search` - Search by name
- `status` - Filter by status (pending, in_progress, completed, blocked)
- `priority` - Filter by priority (low, medium, high, critical)
- `component_type` - Filter by type (page, component, service, utility)
- `sort_by` - Sort field (name, priority, status, created_at, due_date)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Shared Components List
- `search` - Search by name
- `category` - Filter by category (api_client, utility, type_definition, business_logic)
- `sort_by` - Sort field (name, created_at, updated_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (e.g., `/app`)