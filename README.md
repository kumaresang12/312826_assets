# Migration Tracker API

API for tracking Angular-to-React migration progress, components, and team members.

## Features

- Track migration components with status, complexity, and phase
- Manage team members and their assignments
- Log and track migration issues
- Dashboard statistics for migration progress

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
- `GET /api/v1/components` - List all components (with filtering and pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update component
- `DELETE /api/v1/components/{id}` - Delete component

### Team Members
- `GET /api/v1/team-members` - List all team members (with filtering and pagination)
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{id}` - Get team member by ID
- `PUT /api/v1/team-members/{id}` - Update team member
- `DELETE /api/v1/team-members/{id}` - Delete team member

### Migration Issues
- `GET /api/v1/migration-issues` - List all migration issues (with filtering and pagination)
- `POST /api/v1/migration-issues` - Create a new migration issue
- `GET /api/v1/migration-issues/{id}` - Get migration issue by ID
- `PUT /api/v1/migration-issues/{id}` - Update migration issue
- `DELETE /api/v1/migration-issues/{id}` - Delete migration issue

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration dashboard statistics

## Query Parameters

### Components
- `search` - Search by component name
- `status` - Filter by status (pending, in_progress, testing, completed, blocked)
- `complexity` - Filter by complexity (simple, medium, complex, very_complex, critical)
- `phase` - Filter by phase (1-5)
- `assignee_id` - Filter by assigned team member
- `sort_by` - Sort field (name, complexity, status, phase, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

### Team Members
- `search` - Search by name or email
- `role` - Filter by role
- `sort_by` - Sort field (name, role, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

### Migration Issues
- `search` - Search by title or description
- `severity` - Filter by severity (low, medium, high, critical)
- `status` - Filter by status (open, in_progress, resolved, closed)
- `component_id` - Filter by related component
- `sort_by` - Sort field (title, severity, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page (max 100)

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional, default: empty)

## Data Storage

This API uses an in-memory data store. Data will be reset when the application restarts. Sample data is automatically seeded on startup.