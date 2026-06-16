# AIRE-Worklist API

Client-facing project management system enabling task creation, assignment, and collaboration.

## Features

- **Client Management**: Create, update, and archive clients with project and task counts
- **Project Management**: Organize work under clients with steps and tasks
- **Task Management**: Full task lifecycle with status tracking, assignments, comments, and attachments
- **Worklist Views**: Flat list and grouped (accordion) views for tasks
- **Dashboard**: Statistics and recent activity overview
- **Marketplace**: Project and task templates
- **Chat**: AI-powered chat conversations
- **Notifications**: Real-time notifications for assignments and updates
- **Favorites**: Quick access to frequently used items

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
4. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t aire-worklist .
```

2. Run the container:
```bash
docker run -p 8000:8000 aire-worklist
```

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Clients
- `GET /api/v1/clients` - List clients with pagination
- `POST /api/v1/clients` - Create client
- `GET /api/v1/clients/{id}` - Get client by ID
- `PUT /api/v1/clients/{id}` - Update client
- `DELETE /api/v1/clients/{id}` - Archive client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/search` - Search projects (autocomplete)
- `GET /api/v1/projects/{id}` - Get project
- `PUT /api/v1/projects/{id}` - Update project
- `DELETE /api/v1/projects/{id}` - Archive project

### Steps
- `GET /api/v1/steps` - List steps
- `POST /api/v1/steps` - Create step
- `GET /api/v1/steps/{id}` - Get step
- `PUT /api/v1/steps/{id}` - Update step
- `DELETE /api/v1/steps/{id}` - Delete step

### Tasks
- `GET /api/v1/tasks` - List tasks with filters
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/tasks/export` - Export tasks (CSV/JSON)
- `POST /api/v1/tasks` - Create task
- `GET /api/v1/tasks/{id}` - Get task with details
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task
- `POST /api/v1/tasks/{id}/complete` - Mark as complete
- `POST /api/v1/tasks/{id}/reopen` - Reopen task
- `POST /api/v1/tasks/{id}/assign` - Assign task

### Comments & Attachments
- `GET /api/v1/tasks/{id}/comments` - List comments
- `POST /api/v1/tasks/{id}/comments` - Add comment
- `GET /api/v1/tasks/{id}/attachments` - List attachments
- `POST /api/v1/tasks/{id}/attachments` - Upload attachment
- `DELETE /api/v1/attachments/{id}` - Delete attachment

### Users
- `GET /api/v1/users` - List users
- `GET /api/v1/users/me` - Get current user
- `GET /api/v1/users/{id}` - Get user
- `PUT /api/v1/users/{id}` - Update user

### Dashboard
- `GET /api/v1/dashboard/stats` - Get statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Marketplace
- `GET /api/v1/marketplace/templates` - List templates
- `GET /api/v1/marketplace/templates/{id}` - Get template
- `POST /api/v1/marketplace/templates/{id}/use` - Use template

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{id}` - Remove favorite

### Chats
- `GET /api/v1/chats` - List chats
- `POST /api/v1/chats` - Create chat
- `GET /api/v1/chats/{id}` - Get chat with messages
- `PUT /api/v1/chats/{id}` - Update chat
- `DELETE /api/v1/chats/{id}` - Delete chat
- `POST /api/v1/chats/{id}/archive` - Archive chat
- `POST /api/v1/chats/{id}/messages` - Send message

### Notifications
- `GET /api/v1/notifications` - List notifications
- `GET /api/v1/notifications/count` - Get unread count
- `PATCH /api/v1/notifications/{id}/read` - Mark as read
- `POST /api/v1/notifications/read-all` - Mark all as read

## Data Model

The API uses an in-memory store with the following entities:
- **Client**: Organization/company
- **Project**: Work container under a client
- **Step**: Phase/stage within a project
- **Task**: Work item within a step
- **Comment**: Discussion on tasks
- **Attachment**: Files attached to tasks
- **User**: System users with roles
- **Template**: Reusable project/task templates
- **Favorite**: User bookmarks
- **Chat**: AI conversation threads
- **Notification**: User alerts

## Environment Variables

- `APP_BASE_PATH`: Optional base path prefix for all routes (default: empty)