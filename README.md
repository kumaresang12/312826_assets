# Code Translation & Quality Governance Platform API

API for managing code translation projects from Python to PHP, quality governance, and deployment tracking.

## Features

- **Project Management**: Create, track, and manage code translation projects
- **Quality Checks**: Track code reviews, unit tests, integration tests, security scans, and performance tests
- **Support Tickets**: Manage issues and requests during translation process
- **Dashboard Statistics**: Get real-time project and quality metrics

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

The API will be available at `http://localhost:8000`

### Docker

1. Build the image:
```bash
docker build -t code-translation-platform .
```

2. Run the container:
```bash
docker run -p 8000:8000 code-translation-platform
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Projects
- `GET /api/v1/projects` - List all projects (with search, status filter, sorting, pagination)
- `POST /api/v1/projects` - Create a new project
- `GET /api/v1/projects/{project_id}` - Get project details
- `PUT /api/v1/projects/{project_id}` - Update a project
- `DELETE /api/v1/projects/{project_id}` - Delete a project (cascades to related records)

### Quality Checks
- `GET /api/v1/quality-checks` - List quality checks (with project, type, result filters)
- `POST /api/v1/quality-checks` - Create a new quality check
- `GET /api/v1/quality-checks/{check_id}` - Get quality check details
- `PUT /api/v1/quality-checks/{check_id}` - Update a quality check
- `DELETE /api/v1/quality-checks/{check_id}` - Delete a quality check

### Support Tickets
- `GET /api/v1/support-tickets` - List support tickets (with search, priority, status filters)
- `POST /api/v1/support-tickets` - Create a new support ticket
- `GET /api/v1/support-tickets/{ticket_id}` - Get support ticket details
- `PUT /api/v1/support-tickets/{ticket_id}` - Update a support ticket
- `DELETE /api/v1/support-tickets/{ticket_id}` - Delete a support ticket

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Data Model

### Project
- Auto-generated project number (PRJ-001, PRJ-002, etc.)
- Source language: Python
- Target language: PHP
- Status: planning, in_progress, testing, deployed, completed
- Completion percentage (0-100)

### Quality Check
- Check types: code_review, unit_test, integration_test, security_scan, performance_test
- Results: passed, failed, pending, in_progress
- Score (0-100)

### Support Ticket
- Auto-generated ticket number (TKT-001, TKT-002, etc.)
- Priority: low, medium, high, critical
- Status: open, in_progress, resolved, closed

## Sample Data

The application comes pre-seeded with sample data:
- 3 translation projects in various stages
- 4 quality checks with different types and results
- 4 support tickets with various priorities