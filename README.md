# Worklist API

API for managing user worklist tasks across projects and journeys.

## Features

- Task management with filtering, sorting, and pagination
- Grouped task views by client and project
- Task export to CSV/JSON
- Client and project management
- Dashboard with task statistics
- User favorites management
- Marketplace for templates and integrations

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

### Using Docker

1. Build the image:
```bash
docker build -t worklist-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Health check endpoint

### Tasks
- `GET /api/v1/tasks` - List worklist tasks (paginated, filterable)
- `GET /api/v1/tasks/grouped` - List tasks grouped by client and project
- `GET /api/v1/tasks/export` - Export tasks to CSV or JSON
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List clients

### Projects
- `GET /api/v1/projects` - List projects
- `GET /api/v1/projects/{project_id}` - Get project details

### Dashboard
- `GET /api/v1/dashboard/summary` - Get dashboard summary statistics

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add favorite
- `DELETE /api/v1/favorites/{favorite_id}` - Remove favorite

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item details

## Query Parameters

### Task List Filters
- `search` - Search across client, project, step names and task type
- `client_id` - Filter by client UUID
- `project_id` - Filter by project UUID
- `task_type` - Filter by type: Review, Approval, Input Required
- `status` - Filter by status: pending, completed
- `sort_by` - Sort field: client_name, project_name, step_name, task_type, assigned_at
- `order` - Sort order: asc, desc
- `page` - Page number (default: 1)
- `page_size` - Results per page (default: 10, max: 100)

## Sample Data

The API comes pre-seeded with sample data including:
- 3 clients (Acme Corporation, TechStart Inc, Global Finance Ltd)
- 4 projects across the clients
- Multiple journeys and steps
- 8 tasks with various statuses and types
- 5 marketplace items

## Environment Variables

- `APP_BASE_PATH` - Optional base path for deployment behind reverse proxy