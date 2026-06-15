# Task Worklist Management API

API for task management with worklist views, assignments, notifications, and integration with marketplace and projects modules.

## Features

- **User Management**: Create, update, and manage users with different roles
- **Team Management**: Organize users into teams with team leads
- **Project Management**: Track projects with status and timelines
- **Task Management**: Full CRUD with assignments, comments, attachments, watchers, and dependencies
- **Worklist Views**: Personal, team, and project-based task lists
- **Dashboard**: Statistics and recent activity
- **Notifications**: Task-related notifications with read status
- **Marketplace**: Browse and manage integrations, templates, and tools
- **Email Settings**: Configure notification preferences

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

### Using Docker

```bash
# Build the image
docker build -t task-worklist-api .

# Run the container
docker run -p 8000:8000 task-worklist-api
```

## API Documentation

Once running, access the interactive API documentation:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{user_id}` - Get user
- `PUT /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Delete user

### Teams
- `GET /api/v1/teams` - List teams
- `POST /api/v1/teams` - Create team
- `GET /api/v1/teams/{team_id}` - Get team
- `PUT /api/v1/teams/{team_id}` - Update team
- `DELETE /api/v1/teams/{team_id}` - Delete team
- `GET /api/v1/teams/{team_id}/members` - List team members
- `POST /api/v1/teams/{team_id}/members` - Add team member
- `DELETE /api/v1/teams/{team_id}/members/{user_id}` - Remove team member

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{project_id}` - Get project
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Tasks
- `GET /api/v1/tasks` - List tasks with filters
- `POST /api/v1/tasks` - Create task
- `POST /api/v1/tasks/bulk` - Bulk update tasks
- `DELETE /api/v1/tasks/bulk` - Bulk delete tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update task
- `DELETE /api/v1/tasks/{task_id}` - Delete task

### Task Sub-resources
- Assignments: `/api/v1/tasks/{task_id}/assignments`
- Comments: `/api/v1/tasks/{task_id}/comments`
- Attachments: `/api/v1/tasks/{task_id}/attachments`
- Watchers: `/api/v1/tasks/{task_id}/watchers`
- Dependencies: `/api/v1/tasks/{task_id}/dependencies`
- Activity: `/api/v1/tasks/{task_id}/activity`

### Worklist
- `GET /api/v1/worklist/my-tasks` - Get current user's tasks
- `GET /api/v1/worklist/team/{team_id}` - Get team's tasks
- `GET /api/v1/worklist/project/{project_id}` - Get project's tasks

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PUT /api/v1/notifications/{notification_id}/read` - Mark as read
- `PUT /api/v1/notifications/mark-all-read` - Mark all as read

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

### Settings
- `GET /api/v1/settings/email` - Get email settings
- `PUT /api/v1/settings/email` - Update email settings

### Admin
- `POST /api/v1/admin/archive-tasks` - Archive old completed tasks

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## Data Storage

This application uses in-memory storage. All data is lost when the application restarts. Sample data is automatically seeded on startup.