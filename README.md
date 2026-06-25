# Migration Tracker API

API for tracking Angular to Vue.js migration progress, modules, and team assignments.

## Features

- **Modules**: Track migration modules with phases, status, progress, and deadlines
- **Team Members**: Manage team members with roles, allocation, and availability
- **Tasks**: Create and track individual migration tasks with assignments
- **Dashboard**: View aggregated statistics and progress metrics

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
   docker build -t migration-tracker .
   ```

2. Run the container:
   ```bash
   docker run -p 8000:8000 migration-tracker
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Modules
- `GET /api/v1/modules` - List all modules (with filtering, sorting, pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get a specific module
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Team Members
- `GET /api/v1/team-members` - List all team members (with filtering, sorting, pagination)
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{member_id}` - Get a specific team member
- `PUT /api/v1/team-members/{member_id}` - Update a team member
- `DELETE /api/v1/team-members/{member_id}` - Delete a team member

### Tasks
- `GET /api/v1/tasks` - List all tasks (with filtering, sorting, pagination)
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get a specific task
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Filtering
- `search` - Search by name/title (case-insensitive)
- `status` - Filter by status
- `phase` - Filter by phase (modules only)
- `priority` - Filter by priority
- `role` - Filter by role (team members only)
- `availability` - Filter by availability (team members only)
- `module_id` - Filter by module (tasks only)
- `assignee_id` - Filter by assignee (tasks only)

### Sorting
- `sort_by` - Field to sort by (default varies by endpoint)
- `order` - Sort order: `asc` or `desc`

### Pagination
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Data Model

### Module
- **Phases**: foundation, core_features, advanced_features, optimization
- **Status**: not_started, in_progress, testing, completed, blocked
- **Priority**: critical, high, medium, low

### Team Member
- **Roles**: program_manager, tech_lead, frontend_developer, qa_engineer, devops_engineer, business_analyst
- **Availability**: available, partially_available, unavailable

### Task
- **Status**: todo, in_progress, in_review, completed, blocked
- **Priority**: critical, high, medium, low

## Environment Variables

- `APP_BASE_PATH` - Optional base path for the application (e.g., `/app`)

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`