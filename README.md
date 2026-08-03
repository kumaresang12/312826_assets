# Migration Tracker API

API for tracking Angular-to-React migration components, tasks, and team progress.

## Features

- **Components**: Track Angular components being migrated to React
- **Team Members**: Manage team members and their allocations
- **Migration Tasks**: Create and track migration tasks with assignments
- **Dashboard**: View aggregated statistics and progress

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
- `GET /api/v1/health` - Check service health

### Components
- `GET /api/v1/components` - List all components with filtering and pagination
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Team Members
- `GET /api/v1/team-members` - List all team members with filtering
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{id}` - Get team member by ID
- `PUT /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Delete a team member

### Migration Tasks
- `GET /api/v1/migration-tasks` - List all migration tasks with filtering
- `POST /api/v1/migration-tasks` - Create a new migration task
- `GET /api/v1/migration-tasks/{id}` - Get migration task by ID
- `PUT /api/v1/migration-tasks/{id}` - Update a migration task
- `DELETE /api/v1/migration-tasks/{id}` - Delete a migration task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Common Filters
- `search` - Search by name/title (case-insensitive)
- `sort_by` - Field to sort by
- `order` - Sort order (asc/desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Component Filters
- `status` - Filter by status (pending, in_progress, migrated, testing, deployed)
- `component_type` - Filter by type (leaf, container, feature_module)
- `priority` - Filter by priority (low, medium, high, critical)
- `assigned_to_id` - Filter by assignee

### Team Member Filters
- `role` - Filter by role (architect, senior_dev, mid_dev, junior_dev, qa_engineer, mentor)
- `is_active` - Filter by active status

### Migration Task Filters
- `status` - Filter by status (backlog, todo, in_progress, review, done)
- `component_id` - Filter by component
- `assigned_to_id` - Filter by assignee

## Data Storage

This application uses in-memory storage. Data is seeded on startup with sample records and persists for the lifetime of the process. Restarting the application resets the data to the initial seed state.

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`