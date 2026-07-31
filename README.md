# Migration Tracker API

API for tracking Angular-to-React migration phases, modules, and team progress.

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
- `GET /api/v1/health` - Check service health

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{id}` - Get module by ID
- `PUT /api/v1/modules/{id}` - Update a module
- `DELETE /api/v1/modules/{id}` - Delete a module

### Issues
- `GET /api/v1/issues` - List all issues (with filtering, sorting, pagination)
- `POST /api/v1/issues` - Create a new issue
- `GET /api/v1/issues/{id}` - Get issue by ID
- `PUT /api/v1/issues/{id}` - Update an issue
- `DELETE /api/v1/issues/{id}` - Delete an issue

### Team Members
- `GET /api/v1/team-members` - List all team members (with filtering, sorting, pagination)
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{id}` - Get team member by ID
- `PUT /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Delete a team member

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Modules
- `search` - Search by module name
- `status` - Filter by status (not_started, in_progress, testing, completed, rolled_back)
- `phase` - Filter by phase (phase_1, phase_2, phase_3, phase_4)
- `sort_by` - Sort field (name, status, progress, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Issues
- `search` - Search by title
- `severity` - Filter by severity (low, medium, high, critical)
- `status` - Filter by status (open, in_progress, resolved, closed)
- `module_id` - Filter by module
- `sort_by` - Sort field (title, severity, status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members
- `search` - Search by name or email
- `role` - Filter by role (senior_developer, mid_developer, junior_developer, qa_engineer, devops_engineer, product_owner)
- `sort_by` - Sort field (name, role, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.

## Environment Variables

- `APP_BASE_PATH` - Optional base path prefix for all routes (default: empty)