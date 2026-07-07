# Worklist App API

API for managing tasks across clients and projects in a centralized worklist application.

## Features

- **Worklist Management**: View and manage tasks organized by client, project, and step
- **Task Management**: Update task status, mark tasks as complete
- **Dashboard**: View summary statistics and recent tasks
- **Marketplace**: Browse templates, tools, accelerators, and integrations
- **Favorites**: Save frequently accessed items for quick access
- **Export**: Export worklist data in CSV or JSON format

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

### Docker

1. Build the image:
```bash
docker build -t worklist-app .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-app
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check API health status

### Worklist
- `GET /api/v1/worklist` - Get worklist tasks (hierarchical or flat view)
- `GET /api/v1/worklist/summary` - Get worklist summary statistics
- `GET /api/v1/worklist/export` - Export worklist data

### Clients
- `GET /api/v1/clients` - List all clients
- `GET /api/v1/clients/{client_id}` - Get client details

### Projects
- `GET /api/v1/projects` - List all projects
- `GET /api/v1/projects/{project_id}` - Get project details

### Steps
- `GET /api/v1/steps` - List all steps

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status
- `POST /api/v1/tasks/{task_id}/complete` - Mark task as completed

### Filters
- `GET /api/v1/filters/options` - Get available filter options

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-tasks` - Get recent tasks

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item details

### Favorites
- `GET /api/v1/favorites` - List favorites
- `POST /api/v1/favorites` - Add a favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove a favorite

### Users
- `GET /api/v1/users/me` - Get current user profile

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Task Status Values

- `Review` - Task is pending review
- `Completed` - Task has been completed
- `Input Required` - Task requires additional input
- `Approval` - Task is pending approval

## Marketplace Categories

- `Template` - Document and workflow templates
- `Tool` - Productivity and calculation tools
- `Accelerator` - Workflow automation accelerators
- `Integration` - Third-party system integrations