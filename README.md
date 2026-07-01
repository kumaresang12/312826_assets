# My Worklist API

API for managing tasks, projects, and clients in a worklist application.

## Features

- **Clients**: Create, read, update, and delete clients
- **Projects**: Manage projects associated with clients
- **Steps**: Define workflow steps within projects
- **Tasks**: Track tasks assigned to steps with status management
- **Filtering**: Search and filter tasks by multiple criteria
- **Pagination**: Paginated list endpoints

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

3. Access the API at `http://localhost:8000/api/v1`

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
- `GET /api/v1/health` - Returns service health status

### Tasks
- `GET /api/v1/tasks` - List tasks with filtering and pagination
- `GET /api/v1/tasks/{task_id}` - Get a single task
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List all clients
- `POST /api/v1/clients` - Create a new client
- `GET /api/v1/clients/{client_id}` - Get a single client
- `PUT /api/v1/clients/{client_id}` - Update a client
- `DELETE /api/v1/clients/{client_id}` - Delete a client

### Projects
- `GET /api/v1/projects` - List projects with filtering and pagination
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details with steps
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project

### Steps
- `GET /api/v1/projects/{project_id}/steps` - List steps for a project
- `POST /api/v1/projects/{project_id}/steps` - Create a step
- `PUT /api/v1/steps/{step_id}` - Update a step
- `DELETE /api/v1/steps/{step_id}` - Delete a step

### Filter Options
- `GET /api/v1/filter-options` - Get available filter options

## Environment Variables

- `APP_BASE_PATH` - Base path prefix for all routes (optional)

## Data Storage

This application uses an in-memory data store. Data will be reset when the application restarts. Sample data is automatically seeded on startup.