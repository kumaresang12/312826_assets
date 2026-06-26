# Migration Tracker API

API for tracking Angular to Vue.js migration progress, components, and test coverage.

## Features

- **Component Management**: Track migration status of Angular components to Vue.js
- **Test Suite Tracking**: Monitor test coverage and passing rates for migrated components
- **Deployment Management**: Track deployments across environments with rollback support
- **Dashboard Summary**: Get aggregated statistics on migration progress

## Quick Start

### Using Python

1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

2. Run the application:
   ```bash
   python app.py
   ```

3. Access the API at `http://localhost:8000`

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
- `GET /api/v1/health` - Service health check

### Components
- `GET /api/v1/components` - List all components with filtering and pagination
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Test Suites
- `GET /api/v1/test-suites` - List all test suites
- `POST /api/v1/test-suites` - Create a new test suite
- `GET /api/v1/test-suites/{id}` - Get test suite by ID
- `PUT /api/v1/test-suites/{id}` - Update a test suite
- `DELETE /api/v1/test-suites/{id}` - Delete a test suite

### Deployments
- `GET /api/v1/deployments` - List all deployments
- `POST /api/v1/deployments` - Create a new deployment
- `GET /api/v1/deployments/{id}` - Get deployment by ID
- `PUT /api/v1/deployments/{id}` - Update a deployment
- `DELETE /api/v1/deployments/{id}` - Delete a deployment
- `POST /api/v1/deployments/{id}/rollback` - Rollback a deployment

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration progress summary

## Query Parameters

### Components
- `search` - Search by component name
- `wave` - Filter by wave (wave_1, wave_2, wave_3)
- `status` - Filter by status (pending, in_progress, testing, completed, blocked)
- `component_type` - Filter by type (smart, presentational, layout, utility)
- `sort_by` - Sort field (name, wave, status, priority, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Test Suites
- `search` - Search by suite name
- `component_id` - Filter by component
- `test_type` - Filter by type (unit, integration, e2e)

### Deployments
- `environment` - Filter by environment (development, staging, production)
- `status` - Filter by status (pending, in_progress, canary, rolling_out, completed, rolled_back, failed)

## Data Model

### Component
- `id` - UUID (auto-generated)
- `name` - Component name (max 200 chars)
- `description` - Optional description (max 1000 chars)
- `angular_path` - Path to Angular component (max 500 chars)
- `vue_path` - Path to Vue component (max 500 chars)
- `wave` - Migration wave (wave_1, wave_2, wave_3)
- `component_type` - Type (smart, presentational, layout, utility)
- `status` - Migration status (default: pending)
- `priority` - Priority level 1-5 (default: 3)
- `dependencies` - Array of component IDs this depends on
- `notes` - Optional notes (max 2000 chars)

### Test Suite
- `id` - UUID (auto-generated)
- `name` - Suite name (max 200 chars)
- `component_id` - Reference to component
- `test_type` - Type (unit, integration, e2e)
- `test_count` - Total number of tests
- `passing_count` - Number of passing tests
- `coverage_percent` - Code coverage percentage (0-100)

### Deployment
- `id` - UUID (auto-generated)
- `version` - Version string (max 50 chars)
- `environment` - Target environment
- `status` - Deployment status (default: pending)
- `rollout_percentage` - Percentage rolled out (0-100)
- `component_ids` - Array of component IDs included
- `release_notes` - Optional release notes (max 2000 chars)

## Business Rules

- Component `name`, `angular_path`, and `vue_path` become immutable once status moves beyond `pending`
- Test suite `passing_count` cannot exceed `test_count`
- Deployment rollback is only allowed for statuses: `in_progress`, `canary`, `rolling_out`
- Deleting a component cascades to delete all associated test suites

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`