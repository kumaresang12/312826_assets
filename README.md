# Worklist Management API

REST API for managing worklist tasks with integration to Projects and Marketplace.

## Features

- **Task Management**: Create, update, delete, and track tasks with status, priority, and due dates
- **Client & Project Management**: Organize work by clients and projects with hierarchical steps
- **Task Grouping**: View tasks grouped by client and project for better organization
- **Assignment Tracking**: Full history of task assignments and reassignments
- **Marketplace Integration**: Link tasks to marketplace items (AI starters, templates, tools)
- **Favorites**: Mark projects, marketplace items, and chats as favorites
- **Chat System**: AI-powered chat conversations with project context
- **Dashboard**: Overview statistics and recent activity feed
- **Export**: Export tasks to CSV or JSON format

## Setup

### Prerequisites

- Python 3.11+
- pip

### Installation

1. Clone the repository
2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Copy environment file (optional):

```bash
cp .env.example .env
```

4. Run the application:

```bash
python app.py
```

The API will be available at `http://localhost:8000`

### Using Docker

```bash
docker build -t worklist-api .
docker run -p 8000:8000 worklist-api
```

## API Documentation

Once running, access the interactive API documentation at:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health
- `GET /api/v1/health` - Health check

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering, sorting, and pagination
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/grouped` - Get tasks grouped by client/project
- `GET /api/v1/tasks/export` - Export tasks to CSV or JSON
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PUT /api/v1/tasks/{task_id}` - Update a task
- `DELETE /api/v1/tasks/{task_id}` - Delete a task (soft delete)
- `PATCH /api/v1/tasks/{task_id}/complete` - Mark task as completed
- `PATCH /api/v1/tasks/{task_id}/reopen` - Reopen a completed task
- `GET /api/v1/tasks/{task_id}/history` - Get task change history

### Clients
- `GET /api/v1/clients` - List clients
- `POST /api/v1/clients` - Create a client
- `GET /api/v1/clients/{client_id}` - Get client details
- `PUT /api/v1/clients/{client_id}` - Update a client
- `DELETE /api/v1/clients/{client_id}` - Delete a client

### Projects
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create a project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project
- `GET /api/v1/projects/{project_id}/steps` - List project steps
- `POST /api/v1/projects/{project_id}/steps` - Create a step

### Steps
- `GET /api/v1/steps/{step_id}` - Get step details
- `PUT /api/v1/steps/{step_id}` - Update a step
- `DELETE /api/v1/steps/{step_id}` - Delete a step

### Users
- `GET /api/v1/users` - List users
- `GET /api/v1/users/me` - Get current user
- `GET /api/v1/users/{user_id}` - Get user details

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get marketplace item details

### Favorites
- `GET /api/v1/favorites` - List user's favorites
- `POST /api/v1/favorites` - Add to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### Chats
- `GET /api/v1/chats` - List user's chats
- `POST /api/v1/chats` - Create a new chat
- `GET /api/v1/chats/{chat_id}` - Get chat with messages
- `PUT /api/v1/chats/{chat_id}` - Update chat
- `DELETE /api/v1/chats/{chat_id}` - Delete chat
- `POST /api/v1/chats/{chat_id}/messages` - Send a message
- `PATCH /api/v1/chats/{chat_id}/archive` - Archive a chat

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity feed

## Data Model

The API uses an in-memory store with the following entities:

- **User**: System users with roles (ADMIN, MANAGER, ASSIGNEE, VIEWER)
- **Client**: Client organizations
- **Project**: Projects under clients with status tracking
- **Step**: Workflow steps within projects
- **Task**: Individual tasks with type, status, priority, and assignments
- **TaskHistory**: Audit log of task changes
- **AssignmentHistory**: History of task assignments
- **MarketplaceItem**: Available tools and templates
- **Favorite**: User's bookmarked items
- **Chat**: Conversation threads
- **Message**: Individual chat messages

## Sample Data

The application seeds sample data on startup including:
- 5 users with different roles
- 4 clients across various industries
- 5 projects with different statuses
- Multiple steps per project
- 15 tasks with various states
- 5 marketplace items
- Sample chat with messages
- Recent activity entries