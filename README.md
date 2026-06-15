# Task Management & Worklist API

API for task creation, assignment, worklist management with email notifications.

## Features

- **User Management**: Create, update, delete users with role-based access
- **Team Management**: Organize users into teams with team leads
- **Project Management**: Track projects with status and ownership
- **Task Management**: Full task lifecycle with assignments, comments, attachments
- **Worklist**: Personal, team, and project-based task views with filtering
- **Notifications**: In-app notifications for task updates
- **Email Settings**: Configurable email notification preferences
- **Marketplace**: Browse templates, integrations, and plugins

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be available at `http://localhost:8000`

### Docker

```bash
# Build the image
docker build -t task-management-api .

# Run the container
docker run -p 8000:8000 task-management-api
```

## API Documentation

Once running, access the interactive API documentation at:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Users
- `GET /api/v1/users` - List users with filtering
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{user_id}` - Get user details
- `PUT /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Delete user (soft delete)

### Teams
- `GET /api/v1/teams` - List teams
- `POST /api/v1/teams` - Create a team
- `GET /api/v1/teams/{team_id}` - Get team details
- `PUT /api/v1/teams/{team_id}` - Update team
- `DELETE /api/v1/teams/{team_id}` - Delete team
- `GET /api/v1/teams/{team_id}/members` - List team members
- `POST /api/v1/teams/{team_id}/members` - Add team member
- `DELETE /api/v1/teams/{team_id}/members/{user_id}` - Remove team member

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create a project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Archive project

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and sorting
- `POST /api/v1/tasks` - Create a task
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update task
- `DELETE /api/v1/tasks/{task_id}` - Delete task
- `PATCH /api/v1/tasks/{task_id}/status` - Update task status

### Task Assignments
- `GET /api/v1/tasks/{task_id}/assignments` - List assignments
- `POST /api/v1/tasks/{task_id}/assignments` - Create assignment
- `DELETE /api/v1/tasks/{task_id}/assignments/{assignment_id}` - Remove assignment

### Task Comments
- `GET /api/v1/tasks/{task_id}/comments` - List comments
- `POST /api/v1/tasks/{task_id}/comments` - Add comment
- `PUT /api/v1/tasks/{task_id}/comments/{comment_id}` - Update comment
- `DELETE /api/v1/tasks/{task_id}/comments/{comment_id}` - Delete comment

### Task Attachments
- `GET /api/v1/tasks/{task_id}/attachments` - List attachments
- `POST /api/v1/tasks/{task_id}/attachments` - Add attachment
- `DELETE /api/v1/tasks/{task_id}/attachments/{attachment_id}` - Delete attachment

### Task Watchers
- `GET /api/v1/tasks/{task_id}/watchers` - List watchers
- `POST /api/v1/tasks/{task_id}/watchers` - Add watcher
- `DELETE /api/v1/tasks/{task_id}/watchers/{watcher_id}` - Remove watcher

### Task Dependencies
- `GET /api/v1/tasks/{task_id}/dependencies` - List dependencies
- `POST /api/v1/tasks/{task_id}/dependencies` - Add dependency
- `DELETE /api/v1/tasks/{task_id}/dependencies/{dependency_id}` - Remove dependency

### Task Activity
- `GET /api/v1/tasks/{task_id}/activity` - Get task activity log

### Worklist
- `GET /api/v1/worklist/my` - Get personal worklist
- `GET /api/v1/worklist/team/{team_id}` - Get team worklist
- `GET /api/v1/worklist/project/{project_id}` - Get project worklist

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark as read
- `POST /api/v1/notifications/read-all` - Mark all as read

### Email Settings
- `GET /api/v1/email/settings` - Get email settings
- `PUT /api/v1/email/settings` - Update email settings

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get item details

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path prefix for all routes | (empty) |

## Data Storage

This application uses in-memory storage. All data is reset when the server restarts. Sample data is automatically seeded on startup.

## Sample Data

The application comes pre-seeded with:
- 4 users (admin, project manager, team lead, team member)
- 2 teams (Engineering, Product)
- 2 projects (Website Redesign, Mobile App Development)
- 5 tasks with various statuses and priorities
- Sample comments, assignments, watchers, and dependencies
- Sample notifications and marketplace items