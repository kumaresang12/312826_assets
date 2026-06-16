# AIRE-Worklist API

Client-facing project management system enabling task creation, assignment, and collaboration.

## Features

- **Client Management**: Create and manage client organizations
- **Project Management**: Organize work into projects with customizable workflows
- **Task Management**: Create, assign, and track tasks through various statuses
- **Step-based Workflow**: Organize tasks into steps within projects
- **Comments & Attachments**: Collaborate on tasks with comments and file attachments
- **Activity Logging**: Track all changes and activities on tasks
- **Notifications**: Stay informed about task assignments and updates
- **Dashboard**: Get an overview of tasks and project statistics
- **Marketplace Templates**: Apply pre-built project templates
- **Favorites**: Save frequently accessed projects and tasks
- **Chat**: Built-in chat functionality for team communication

## Tech Stack

- **Framework**: FastAPI
- **Runtime**: Python 3.11+
- **Storage**: In-memory (no database required)
- **Server**: Uvicorn

## Quick Start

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

3. Run the application:
```bash
python app.py
```

4. Access the API at `http://localhost:8000`

5. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t aire-worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 aire-worklist-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get client by ID
- `PUT /api/v1/clients/{client_id}` - Update a client
- `DELETE /api/v1/clients/{client_id}` - Delete a client

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/search` - Search projects (autocomplete)
- `GET /api/v1/projects/{project_id}` - Get project by ID
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Steps
- `GET /api/v1/steps` - List all steps
- `POST /api/v1/steps` - Create a new step
- `GET /api/v1/steps/{step_id}` - Get step by ID
- `PUT /api/v1/steps/{step_id}` - Update a step
- `DELETE /api/v1/steps/{step_id}` - Delete a step

### Tasks
- `GET /api/v1/tasks` - List all tasks (flat view)
- `GET /api/v1/tasks/grouped` - List tasks grouped by client/project
- `GET /api/v1/tasks/export` - Export tasks to CSV/JSON
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task
- `POST /api/v1/tasks/{task_id}/complete` - Mark task as completed
- `POST /api/v1/tasks/{task_id}/assign` - Assign task to user
- `POST /api/v1/tasks/{task_id}/watch` - Watch a task
- `DELETE /api/v1/tasks/{task_id}/watch` - Unwatch a task

### Comments
- `GET /api/v1/tasks/{task_id}/comments` - List comments for a task
- `POST /api/v1/tasks/{task_id}/comments` - Add comment to task
- `GET /api/v1/tasks/{task_id}/comments/{comment_id}` - Get a specific comment
- `PUT /api/v1/tasks/{task_id}/comments/{comment_id}` - Update a comment
- `DELETE /api/v1/tasks/{task_id}/comments/{comment_id}` - Delete a comment

### Attachments
- `GET /api/v1/tasks/{task_id}/attachments` - List attachments for a task
- `POST /api/v1/tasks/{task_id}/attachments` - Upload attachment to task
- `DELETE /api/v1/tasks/{task_id}/attachments/{attachment_id}` - Delete an attachment

### Activity
- `GET /api/v1/tasks/{task_id}/activity` - List activity log for a task

### Users
- `GET /api/v1/users` - List all users
- `POST /api/v1/users` - Create a new user
- `GET /api/v1/users/me` - Get current user profile
- `PUT /api/v1/users/me` - Update current user profile
- `GET /api/v1/users/{user_id}` - Get user by ID
- `PUT /api/v1/users/{user_id}` - Update a user
- `DELETE /api/v1/users/{user_id}` - Delete a user

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/templates` - List marketplace templates
- `GET /api/v1/marketplace/templates/{template_id}` - Get template details
- `POST /api/v1/marketplace/templates/{template_id}/apply` - Apply template

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Chats
- `GET /api/v1/chats` - List user chats
- `POST /api/v1/chats` - Create a new chat
- `GET /api/v1/chats/{chat_id}` - Get chat by ID
- `PUT /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/archive` - Archive a chat
- `GET /api/v1/chats/{chat_id}/messages` - List messages in a chat
- `POST /api/v1/chats/{chat_id}/messages` - Send message in chat

### Notifications
- `GET /api/v1/notifications` - List user notifications
- `GET /api/v1/notifications/count` - Get unread notification count
- `PATCH /api/v1/notifications/{notification_id}/read` - Mark notification as read
- `POST /api/v1/notifications/mark-all-read` - Mark all notifications as read

## Task Statuses

- `review` - Task is under review
- `approval` - Task is pending approval
- `input_required` - Task requires additional input
- `completed` - Task is completed

## Task Priorities

- `low`
- `medium`
- `high`
- `critical`

## User Roles

- `admin` - Full system access
- `project_manager` - Manage projects and tasks
- `team_member` - Work on assigned tasks
- `client` - View projects and provide feedback
- `stakeholder` - View-only access

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_BASE_PATH` | Base path for API routes | (empty) |

## Sample Data

The application starts with pre-seeded sample data including:
- 5 users with different roles
- 4 clients
- 4 projects
- 7 workflow steps
- 10 tasks in various statuses
- 4 marketplace templates
- Sample notifications and chat messages

## License

MIT