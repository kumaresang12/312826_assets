# Beta Task Management System API

REST API for managing tasks, projects, and team collaboration.

## Features

- **Projects**: Create, update, delete, and list projects with status tracking
- **Tasks**: Full task management with priorities, due dates, and assignments
- **Team Members**: Manage team members with roles and activity status
- **Dashboard**: Get aggregated statistics across all entities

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

### Using Docker

1. Build the image:
   ```bash
   docker build -t beta-task-management .
   ```

2. Run the container:
   ```bash
   docker run -p 8000:8000 beta-task-management
   ```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project
- `GET /api/v1/projects/{project_id}/tasks` - List tasks for a project

### Tasks
- `GET /api/v1/tasks` - List all tasks
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task

### Team Members
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{member_id}` - Get team member by ID
- `PUT /api/v1/team-members/{member_id}` - Update a team member
- `DELETE /api/v1/team-members/{member_id}` - Delete a team member

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## Query Parameters

### Projects
- `search` - Search by project name
- `status` - Filter by status (active, archived, on_hold)
- `sort_by` - Sort by field (name, created_at, updated_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Tasks
- `search` - Search by task title
- `project_id` - Filter by project
- `status` - Filter by status (todo, in_progress, in_review, done)
- `priority` - Filter by priority (low, medium, high, urgent)
- `assignee_id` - Filter by assignee
- `due_before` - Filter tasks due before date
- `due_after` - Filter tasks due after date
- `sort_by` - Sort by field (title, due_date, priority, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members
- `search` - Search by name or email
- `role` - Filter by role (admin, manager, developer, designer, viewer)
- `is_active` - Filter by active status
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.