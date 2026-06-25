# Migration Tracker API

API for tracking Java-to-Python microservice migration progress, service status, and team metrics.

## Features

- **Service Management**: Track microservices being migrated from Java to Python
- **Migration Events**: Log deployments, incidents, checkpoints, rollbacks, and cutovers
- **Team Members**: Manage team assignments and onboarding status
- **Dashboard**: View aggregated migration metrics and progress

## Quick Start

### Prerequisites

- Python 3.11+
- pip

### Installation

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`.

### Using Docker

```bash
# Build the image
docker build -t migration-tracker-api .

# Run the container
docker run -p 8000:8000 migration-tracker-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Check service health

### Services
- `GET /api/v1/services` - List all services (with filtering, sorting, pagination)
- `POST /api/v1/services` - Create a new service
- `GET /api/v1/services/{service_id}` - Get service details
- `PUT /api/v1/services/{service_id}` - Update a service
- `DELETE /api/v1/services/{service_id}` - Delete a service

### Migration Events
- `GET /api/v1/migration-events` - List migration events
- `POST /api/v1/migration-events` - Create a migration event
- `GET /api/v1/migration-events/{event_id}` - Get event details
- `PUT /api/v1/migration-events/{event_id}` - Update an event
- `DELETE /api/v1/migration-events/{event_id}` - Delete an event

### Team Members
- `GET /api/v1/team-members` - List team members
- `POST /api/v1/team-members` - Add a team member
- `GET /api/v1/team-members/{member_id}` - Get member details
- `PUT /api/v1/team-members/{member_id}` - Update a member
- `DELETE /api/v1/team-members/{member_id}` - Remove a member

### Dashboard
- `GET /api/v1/dashboard/summary` - Get migration dashboard summary metrics

## Query Parameters

### Services List
- `search` - Search by service name
- `status` - Filter by status (not_started, in_progress, parallel_run, completed, rollback)
- `wave` - Filter by migration wave (1-4)
- `complexity` - Filter by complexity (low, medium, high)
- `sort_by` - Sort field (name, wave, status, parity_score, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number (default: 1)
- `page_size` - Items per page (default: 20, max: 100)

### Migration Events List
- `service_id` - Filter by service
- `event_type` - Filter by type (deployment, incident, checkpoint, rollback, cutover)
- `sort_by` - Sort field (event_date, event_type, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

### Team Members List
- `search` - Search by name or email
- `role` - Filter by role (developer, tech_lead, architect, devops, qa)
- `onboarding_status` - Filter by status (not_started, in_progress, completed)
- `sort_by` - Sort field (name, role, onboarding_status, created_at)
- `order` - Sort order (asc, desc)
- `page` - Page number
- `page_size` - Items per page

## API Documentation

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Environment Variables

- `APP_BASE_PATH` - Optional base path for reverse proxy deployments

## Data Storage

This application uses in-memory storage. Data will be reset when the application restarts. Sample data is automatically seeded on startup.