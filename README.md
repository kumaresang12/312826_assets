# Worklist Application API

API for managing tasks assigned to users across multiple clients and projects.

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

The API will be available at `http://localhost:8000`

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
- `GET /api/v1/worklist` - Get user's worklist (supports hierarchical/flat view)
- `GET /api/v1/worklist/summary` - Get worklist summary statistics

### Clients
- `GET /api/v1/clients` - List all clients
- `GET /api/v1/clients/{client_id}` - Get client by ID

### Projects
- `GET /api/v1/projects` - List all projects
- `GET /api/v1/projects/{project_id}` - Get project by ID

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task by ID
- `PATCH /api/v1/tasks/{task_id}/complete` - Mark task as completed
- `PATCH /api/v1/tasks/{task_id}/status` - Update task status

### Filters
- `GET /api/v1/filters/options` - Get available filter options

### Users
- `GET /api/v1/users/me` - Get current user profile

## Query Parameters

### Worklist Endpoint

| Parameter | Type | Description |
|-----------|------|-------------|
| search | string | Search by client, project, or step name |
| client_id | string[] | Filter by client IDs (repeatable) |
| project_id | string[] | Filter by project IDs (repeatable) |
| status | string[] | Filter by status (repeatable) |
| page | integer | Page number (default: 1) |
| page_size | integer | Results per page (default: 10, max: 100) |
| view | string | "hierarchical" or "flat" (default: hierarchical) |

### Task Statuses

- `review` - Task is under review
- `completed` - Task is completed
- `input_required` - Task requires input
- `approval` - Task awaiting approval

## Sample Data

The application is pre-seeded with:
- 1 demo user (Matthew Hogger, Solution Architect)
- 3 clients (Acme Corporation, TechStart Inc, Global Industries)
- 4 projects across the clients
- 6 workflow steps
- 12 tasks in various statuses