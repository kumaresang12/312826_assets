# Worklist Application API

API for managing tasks assigned to users across multiple clients and projects.

## Features

- **Worklist Management**: View and filter tasks organized by client, project, and step
- **Task Tracking**: Update task statuses (Review, Approval, Completed, Input Required)
- **Dashboard**: View summary statistics and recent activity
- **Marketplace**: Browse templates, accelerators, components, and integrations
- **Favorites**: Save frequently accessed items for quick access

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
docker build -t worklist-app .
```

2. Run the container:
```bash
docker run -p 8000:8000 worklist-app
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Worklist
- `GET /api/v1/worklist` - Get user's worklist with filtering and pagination
- `GET /api/v1/worklist/summary` - Get worklist summary statistics

### Tasks
- `GET /api/v1/tasks/{task_id}` - Get task details
- `PATCH /api/v1/tasks/{task_id}` - Update task status

### Clients
- `GET /api/v1/clients` - List all clients
- `GET /api/v1/clients/{client_id}` - Get client details

### Projects
- `GET /api/v1/projects` - List all projects
- `GET /api/v1/projects/{project_id}` - Get project details with steps

### Steps
- `GET /api/v1/steps` - List all steps

### Filters
- `GET /api/v1/filters` - Get available filter options

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/recent-tasks` - Get recently updated tasks

### Marketplace
- `GET /api/v1/marketplace/items` - List marketplace items
- `GET /api/v1/marketplace/items/{item_id}` - Get marketplace item details

### Favorites
- `GET /api/v1/favorites` - List user favorites
- `POST /api/v1/favorites` - Add item to favorites
- `DELETE /api/v1/favorites/{favorite_id}` - Remove from favorites

### User
- `GET /api/v1/user/profile` - Get current user profile

## Query Parameters

### Worklist Endpoint

| Parameter | Type | Description |
|-----------|------|-------------|
| search | string | Search across client, project, step names |
| client_id | string[] | Filter by client ID(s) |
| project_id | string[] | Filter by project ID(s) |
| status | string[] | Filter by status (Review, Approval, Completed, Input Required) |
| view | string | Display mode: "hierarchical" or "flat" |
| page | int | Page number (default: 1) |
| page_size | int | Items per page (default: 10, max: 100) |

## Data Model

- **User**: User profile information
- **Client**: Client organizations
- **Project**: Projects belonging to clients
- **Step**: Project phases/steps
- **Task**: Work items assigned to users
- **MarketplaceItem**: Templates and tools available in marketplace
- **Favorite**: User's saved items

## Technology Stack

- **Framework**: FastAPI
- **Server**: Uvicorn
- **Validation**: Pydantic v2
- **Storage**: In-memory (for demo purposes)