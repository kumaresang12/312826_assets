# Migration Tracker API

API for tracking Angular-to-React migration project progress, components, and team performance.

## Features

- **Component Tracking**: Track migration status of individual components
- **Team Management**: Manage team members and their assignments
- **Phase Management**: Organize migration into phases with budgets
- **Dashboard Stats**: Get aggregated statistics for project overview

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
- `GET /api/v1/health` - Service health check

### Components
- `GET /api/v1/components` - List all components (with filtering/pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Team Members
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Add a new team member
- `GET /api/v1/team-members/{id}` - Get team member by ID
- `PUT /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Remove a team member

### Phases
- `GET /api/v1/phases` - List all project phases
- `GET /api/v1/phases/{id}` - Get phase by ID
- `PUT /api/v1/phases/{id}` - Update phase status and metrics

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Components List
- `search` - Search by component name
- `status` - Filter by status (pending, in_progress, migrated, testing, completed)
- `priority` - Filter by priority (P0, P1, P2, P3)
- `phase` - Filter by phase number (0-4)
- `assigned_to` - Filter by assigned team member ID
- `sort_by` - Sort field (name, priority, status, created_at, estimated_hours)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members List
- `search` - Search by name or email
- `role` - Filter by role
- `sort_by` - Sort field (name, role, skill_level, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`