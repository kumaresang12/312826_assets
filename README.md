# Service Request Tracker API

API for managing service requests, users, categories, and SLA rules.

## Features

- User authentication with role-based access (employee, agent, admin)
- Service request management with full CRUD operations
- Request categorization and sub-categories
- SLA rules and status tracking
- Comments with 15-minute edit/delete window
- Activity logging for audit trail
- Dashboard statistics and KPIs
- Bulk operations for requests

## Quick Start

### Using Docker

```bash
docker build -t service-request-tracker .
docker run -p 8000:8000 service-request-tracker
```

### Using Python

```bash
pip install -r requirements.txt
python app.py
```

## API Documentation

Once running, access the interactive API documentation at:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Default Users

The application seeds with the following test users:

| Email | Password | Role |
|-------|----------|------|
| admin@company.com | admin123 | admin |
| john.agent@company.com | agent123 | agent |
| mary.agent@company.com | agent123 | agent |
| bob.employee@company.com | employee123 | employee |
| alice.employee@company.com | employee123 | employee |

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Authenticate user

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Requests
- `GET /api/v1/requests` - List requests with filtering/pagination
- `POST /api/v1/requests` - Create new request
- `GET /api/v1/requests/{id}` - Get request details
- `PUT /api/v1/requests/{id}` - Update request
- `DELETE /api/v1/requests/{id}` - Delete request
- `PATCH /api/v1/requests/bulk` - Bulk update requests

### Comments
- `GET /api/v1/requests/{id}/comments` - Get request comments
- `POST /api/v1/requests/{id}/comments` - Add comment
- `PUT /api/v1/comments/{id}` - Update comment (15-min window)
- `DELETE /api/v1/comments/{id}` - Delete comment (15-min window)

### Categories
- `GET /api/v1/categories` - List categories
- `POST /api/v1/categories` - Create category
- `PUT /api/v1/categories/{id}` - Update category
- `DELETE /api/v1/categories/{id}` - Delete category
- `POST /api/v1/categories/reorder` - Reorder categories

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user

### SLA Rules
- `GET /api/v1/sla-rules` - List SLA rules
- `POST /api/v1/sla-rules` - Create SLA rule
- `PUT /api/v1/sla-rules/{id}` - Update SLA rule
- `DELETE /api/v1/sla-rules/{id}` - Delete SLA rule

### Settings
- `GET /api/v1/settings` - Get settings
- `PUT /api/v1/settings` - Update settings

### Health
- `GET /api/v1/health` - Health check

## Status Workflow

Requests follow this status workflow:
- `new` → `in_progress`
- `in_progress` → `pending` | `resolved`
- `pending` → `in_progress` | `resolved`
- `resolved` → `closed`
- `closed` (terminal state)

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |