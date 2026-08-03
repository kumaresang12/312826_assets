# Migration Tracker API

API for tracking Angular to React migration progress, component status, and team performance.

## Features

- Track migration components across different waves and categories
- Manage team members with React proficiency levels
- Log and track migration issues
- Dashboard statistics for migration progress

## Setup

### Local Development

1. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Run the server:
   ```bash
   python app.py
   ```

4. Access the API at `http://localhost:8000/api/v1`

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

### Components
- `GET /api/v1/components` - List all components with filtering
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update component
- `DELETE /api/v1/components/{id}` - Delete component

### Team Members
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Add a new team member
- `GET /api/v1/team-members/{id}` - Get team member by ID
- `PUT /api/v1/team-members/{id}` - Update team member
- `DELETE /api/v1/team-members/{id}` - Remove team member

### Issues
- `GET /api/v1/issues` - List all issues with filtering
- `POST /api/v1/issues` - Create a new issue
- `GET /api/v1/issues/{id}` - Get issue by ID
- `PUT /api/v1/issues/{id}` - Update issue
- `DELETE /api/v1/issues/{id}` - Delete issue

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics

## Query Parameters

### Components
- `search` - Search by component name
- `status` - Filter by status (pending, in_progress, testing, migrated, decommissioned)
- `wave` - Filter by wave (foundation, coexistence, acceleration, completion)
- `category` - Filter by category (critical_path, high_traffic, medium_traffic, low_traffic)
- `sort_by` - Sort field (name, status, wave, created_at, updated_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members
- `search` - Search by name or email
- `role` - Filter by role (developer, tech_lead, qa_engineer, devops_engineer)
- `proficiency` - Filter by proficiency (angular_only, learning_react, react_proficient, react_expert)
- `sort_by` - Sort field (name, role, proficiency, training_hours, created_at)
- `order` - Sort order (asc, desc)

### Issues
- `search` - Search by title or description
- `severity` - Filter by severity (critical, high, medium, low)
- `status` - Filter by status (open, in_progress, resolved, closed)
- `component_id` - Filter by component
- `assignee_id` - Filter by assignee
- `sort_by` - Sort field (title, severity, status, created_at, updated_at)
- `order` - Sort order (asc, desc)

## API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`