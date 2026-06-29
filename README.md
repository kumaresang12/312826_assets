# Migration Tracker API

API for tracking Angular-to-Vue migration projects, components, and test coverage.

## Features

- **Projects**: Track migration projects with status, progress, and target dates
- **Components**: Manage individual components being migrated (pages, services, directives, pipes)
- **Test Results**: Record and track test coverage for migrated components
- **Dashboard**: Get aggregated statistics across all projects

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
   docker build -t migration-tracker-api .
   ```

2. Run the container:
   ```bash
   docker run -p 8000:8000 migration-tracker-api
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Projects
- `GET /api/v1/projects` - List all projects (with filtering, sorting, pagination)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{id}` - Get project details
- `PUT /api/v1/projects/{id}` - Update a project
- `DELETE /api/v1/projects/{id}` - Delete a project

### Components
- `GET /api/v1/components` - List all components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component details
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Test Results
- `GET /api/v1/test-results` - List all test results (with filtering, sorting, pagination)
- `POST /api/v1/test-results` - Record a new test result
- `GET /api/v1/test-results/{id}` - Get test result details
- `DELETE /api/v1/test-results/{id}` - Delete a test result

### Dashboard
- `GET /api/v1/dashboard/stats` - Get aggregated statistics

## Query Parameters

### Filtering
- Projects: `search`, `status`
- Components: `search`, `project_id`, `status`, `component_type`
- Test Results: `project_id`, `component_id`, `test_type`, `passed`

### Sorting
- `sort_by` - Field to sort by
- `order` - `asc` or `desc`

### Pagination
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Model

### Project Status
- `planning`, `in_progress`, `testing`, `completed`, `on_hold`

### Component Types
- `page`, `component`, `service`, `directive`, `pipe`

### Component Status
- `pending`, `in_progress`, `migrated`, `tested`, `verified`

### Test Types
- `unit`, `integration`, `e2e`, `visual_regression`

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes