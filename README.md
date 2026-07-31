# Migration Tracker API

API for tracking Angular-to-React migration progress, module status, and team assignments.

## Features

- **Module Management**: Track migration modules with phases, priorities, and progress
- **Team Management**: Manage team members with roles, skills, and availability
- **Task Tracking**: Create and track migration tasks with assignments and due dates
- **Dashboard Statistics**: Get aggregated migration progress and metrics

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

### Using Docker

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
- `GET /api/v1/health` - Service health status

### Modules
- `GET /api/v1/modules` - List all modules (with filtering and pagination)
- `POST /api/v1/modules` - Create a new module
- `GET /api/v1/modules/{module_id}` - Get module details
- `PUT /api/v1/modules/{module_id}` - Update a module
- `DELETE /api/v1/modules/{module_id}` - Delete a module

### Team Members
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{member_id}` - Get team member details
- `PUT /api/v1/team-members/{member_id}` - Update a team member
- `DELETE /api/v1/team-members/{member_id}` - Delete a team member

### Tasks
- `GET /api/v1/tasks` - List all tasks
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Dashboard
- `GET /api/v1/dashboard/stats` - Get migration statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Module
- Represents a migration module/component
- Tracks phase (1-4), priority (1-10), status, and progress
- Supports test coverage tracking

### Team Member
- Represents a team member working on the migration
- Roles: architect, tech_lead, frontend_engineer, qa_lead, consultant
- Tracks availability and allocation percentage

### Task
- Represents individual migration tasks
- Linked to modules and optionally to assignees
- Tracks status, priority, due dates, and effort estimates