# Migration Tracker API

API for tracking Angular-to-React migration progress, components, and team assignments.

## Features

- Track migration components with status, phase, and complexity
- Manage team members and their assignments
- Log and track defects found during migration
- Dashboard with comprehensive migration statistics

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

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

### Using Docker

1. Build the image:
```bash
docker build -t migration-tracker-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Components
- `GET /api/v1/components` - List all components (with filtering, sorting, pagination)
- `POST /api/v1/components` - Create a new component
- `GET /api/v1/components/{id}` - Get component by ID
- `PUT /api/v1/components/{id}` - Update a component
- `DELETE /api/v1/components/{id}` - Delete a component

### Team Members
- `GET /api/v1/team-members` - List all team members
- `POST /api/v1/team-members` - Create a new team member
- `GET /api/v1/team-members/{id}` - Get team member by ID
- `PUT /api/v1/team-members/{id}` - Update a team member
- `DELETE /api/v1/team-members/{id}` - Delete a team member

### Defects
- `GET /api/v1/defects` - List all defects
- `POST /api/v1/defects` - Create a new defect
- `GET /api/v1/defects/{id}` - Get defect by ID
- `PUT /api/v1/defects/{id}` - Update a defect
- `DELETE /api/v1/defects/{id}` - Delete a defect

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard statistics

## Query Parameters

### Components List
- `search` - Search by component name
- `status` - Filter by status (pending, in_progress, testing, completed, blocked)
- `phase` - Filter by phase (phase_1, phase_2a, phase_2b, phase_2c, phase_3a, phase_3b)
- `assignee_id` - Filter by assigned team member
- `complexity` - Filter by complexity (low, medium, high, critical)
- `sort_by` - Sort field (name, story_points, due_date, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Team Members List
- `search` - Search by name or email
- `role` - Filter by role (engineer, contractor, consultant, lead)
- `react_experience` - Filter by React experience (true/false)
- `sort_by` - Sort field (name, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Defects List
- `search` - Search by title or description
- `severity` - Filter by severity (p0, p1, p2, p3)
- `status` - Filter by status (open, investigating, in_progress, resolved, closed)
- `component_id` - Filter by related component
- `assignee_id` - Filter by assignee
- `sort_by` - Sort field (created_at, severity, title)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Storage

This application uses an in-memory data store. Data is pre-seeded with sample records on startup but will be reset when the application restarts.

## Environment Variables

- `APP_BASE_PATH` - Optional base path for deployment behind a reverse proxy