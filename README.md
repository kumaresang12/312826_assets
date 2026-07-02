# Projects View and Management API

API for managing transformation projects with CRUD operations, archiving, and team collaboration features.

## Features

- **Project Management**: Create, list, and archive transformation projects
- **Client Management**: List available clients for project association
- **User Management**: Get current user profile
- **Team Collaboration**: Assign users to projects and track ownership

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

### Using Docker

1. Build the image:
```bash
docker build -t projects-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 projects-api
```

## API Endpoints

### Projects

- `GET /api/v1/projects` - List all active projects with filtering, sorting, and pagination
- `POST /api/v1/projects` - Create a new project
- `POST /api/v1/projects/{project_id}/archive` - Archive a project

### Clients

- `GET /api/v1/clients` - List all clients

### Users

- `GET /api/v1/users/me` - Get current user profile

### Health

- `GET /api/v1/health` - Health check endpoint

## Query Parameters for List Projects

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| search | string | - | Search by project or client name |
| filter | string | all | Filter: all, created_by_me, assigned_to_me |
| sort_by | string | created_at | Sort by: name, created_at, client_name |
| order | string | desc | Order: asc, desc |
| page | integer | 1 | Page number |
| page_size | integer | 20 | Items per page (max 100) |

## Sample Data

The API comes pre-seeded with:
- 4 users including the current user (Matthew Hogger)
- 4 clients (Acme Corporation, TechVentures Inc, Global Finance Partners, HealthCare Solutions)
- 4 active projects with various assignments

## API Documentation

- OpenAPI docs: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`