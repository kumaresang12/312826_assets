# My Worklist API

Centralized task management hub API for aggregating tasks across clients, projects, and workflow steps.

## Features

- **Worklist Management**: View and manage tasks organized by Client → Project → Step hierarchy
- **Client Management**: CRUD operations for client organizations
- **Project Management**: Manage projects with favorite functionality
- **Step Management**: Define workflow steps within projects
- **Task Management**: Create and track tasks with status updates
- **Dashboard**: View statistics and recent activity
- **Marketplace**: Browse templates, accelerators, and integrations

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
docker build -t my-worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 my-worklist-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Worklist
- `GET /api/v1/worklist` - Get hierarchical task list
- `GET /api/v1/worklist/filters` - Get available filter options
- `GET /api/v1/worklist/export` - Export worklist to CSV/JSON

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get client details
- `PUT /api/v1/clients/{client_id}` - Update a client
- `DELETE /api/v1/clients/{client_id}` - Delete a client

### Projects
- `GET /api/v1/projects` - List all projects
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details with steps and tasks
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project
- `POST /api/v1/projects/{project_id}/favorite` - Toggle favorite status

### Steps
- `GET /api/v1/steps` - List all steps
- `POST /api/v1/steps` - Create a new step
- `GET /api/v1/steps/{step_id}` - Get step details
- `PUT /api/v1/steps/{step_id}` - Update a step
- `DELETE /api/v1/steps/{step_id}` - Delete a step

### Tasks
- `GET /api/v1/tasks` - List all tasks
- `POST /api/v1/tasks` - Create a new task
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Users
- `GET /api/v1/users` - List all users
- `GET /api/v1/users/me` - Get current user profile
- `GET /api/v1/users/{user_id}` - Get user details

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-activity` - Get recent activity

### Favorites
- `GET /api/v1/favorites` - Get favorite projects

### Marketplace
- `GET /api/v1/marketplace` - List marketplace items
- `GET /api/v1/marketplace/{item_id}` - Get marketplace item details

## Task Statuses

- `review` - Task is under review
- `approval` - Task requires approval
- `input_required` - Additional input is needed
- `completed` - Task is completed

## Project Statuses

- `active` - Project is actively being worked on
- `completed` - Project has been completed
- `on_hold` - Project is temporarily paused
- `archived` - Project has been archived

## Default User

The application comes pre-seeded with a default user:
- **Name**: Matthew Hogger
- **Role**: Solution Architect
- **Email**: matthew.hogger@company.com

## Environment Variables

- `APP_BASE_PATH` - Base path for the application (optional, defaults to empty)