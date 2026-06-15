# Task Management & Worklist API

API for task creation, assignment, worklist views, and email notifications integrated with marketplace and projects modules.

## Features

- **User Management**: Create, update, delete, and list users with role-based filtering
- **Team Management**: Organize users into teams with leads and members
- **Project Management**: Track projects with status, dates, and ownership
- **Task Management**: Full task lifecycle with assignments, comments, attachments, watchers, and dependencies
- **Worklist Views**: Personal, team, and project-based task worklists with filtering and sorting
- **Dashboard Stats**: Aggregated statistics for tasks by status, priority, and timeline
- **Marketplace**: Browse and manage templates, integrations, and plugins
- **Notifications**: Track task-related notifications with read/unread status
- **Email Integration**: Test email functionality

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

3. Access the API at `http://localhost:8000`

4. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t task-management-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 task-management-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Users
- `GET /api/v1/users` - List users with filtering
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/{user_id}` - Get user details
- `PUT /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Delete user

### Teams
- `GET /api/v1/teams` - List teams
- `POST /api/v1/teams` - Create a new team
- `GET /api/v1/teams/{team_id}` - Get team details
- `PUT /api/v1/teams/{team_id}` - Update team
- `DELETE /api/v1/teams/{team_id}` - Delete team
- `GET /api/v1/teams/{team_id}/members` - List team members
- `POST /api/v1/teams/{team_id}/members` - Add team member
- `DELETE /api/v1/teams/{team_id}/members/{user_id}` - Remove team member

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update project
- `DELETE /api/v1/projects/{project_id}` - Delete project

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and sorting
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task details with related data
- `PUT /api/v1/tasks/{task_id}` - Update task
- `DELETE /api/v1/tasks/{task_id}` - Delete task

### Task Assignments
- `GET /api/v1/tasks/{task_id}/assignments` - List task assignments
- `POST /api/v1/tasks/{task_id}/assignments` - Assign user to task
- `DELETE /api/v1/tasks/{task_id}/assignments/{assignment_id}` - Remove assignment

### Task Comments
- `GET /api/v1/tasks/{task_id}/comments` - List task comments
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
- `GET /api/v1/tasks/{task_id}/activity` - List task activity log

### Worklist
- `GET /api/v1/worklist/my-tasks` - Personal worklist
- `GET /api/v1/worklist/team` - Team worklist
- `GET /api/v1/worklist/project` - Project worklist

### Dashboard
- `GET /api/v1/dashboard/stats` - Dashboard statistics

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `POST /api/v1/marketplace/items` - Create marketplace item
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item
- `PUT /api/v1/marketplace/items/{item_id}` - Update marketplace item
- `DELETE /api/v1/marketplace/items/{item_id}` - Delete marketplace item

### Notifications
- `GET /api/v1/notifications` - List notifications
- `PUT /api/v1/notifications/{notification_id}/read` - Mark as read
- `PUT /api/v1/notifications/mark-all-read` - Mark all as read

### Email
- `POST /api/v1/email/send-test` - Send test email

## Data Storage

This API uses an in-memory data store. All data will be reset when the server restarts. Sample data is automatically seeded on startup including:

- 5 users with different roles
- 2 teams
- 2 projects
- 4 tasks with comments, attachments, and dependencies
- 3 marketplace items

## Environment Variables

- `APP_BASE_PATH` - Optional base path for all routes (default: empty)