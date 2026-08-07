# Service Request Tracker API

API for managing service requests, users, and support tickets.

## Features

- User management with role-based access (employee, agent, admin)
- Service request tracking with SLA monitoring
- Comment system with public and internal notes
- Activity logging for audit trail
- Category management
- Dashboard metrics and reports
- Export functionality for requests and reports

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
docker build -t service-request-tracker .
```

2. Run the container:
```bash
docker run -p 8000:8000 service-request-tracker
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Default Users

The application comes with seeded test data:

| Email | Password | Role |
|-------|----------|------|
| admin@company.com | admin123 | Admin |
| john.agent@company.com | agent123 | Agent |
| mary.agent@company.com | agent123 | Agent |
| bob.employee@company.com | emp123 | Employee |
| alice.employee@company.com | emp123 | Employee |

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/logout` - Logout

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/{id}` - Get user
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### Requests
- `GET /api/v1/requests` - List requests
- `POST /api/v1/requests` - Create request
- `GET /api/v1/requests/{id}` - Get request details
- `PUT /api/v1/requests/{id}` - Update request
- `DELETE /api/v1/requests/{id}` - Delete request
- `PUT /api/v1/requests/bulk` - Bulk update requests
- `GET /api/v1/requests/export` - Export requests to CSV

### Comments
- `GET /api/v1/requests/{id}/comments` - Get comments
- `POST /api/v1/requests/{id}/comments` - Add comment

### Activity
- `GET /api/v1/requests/{id}/activity` - Get activity log

### Categories
- `GET /api/v1/categories` - List categories
- `POST /api/v1/categories` - Create category
- `PUT /api/v1/categories/{id}` - Update category
- `DELETE /api/v1/categories/{id}` - Delete category

### Dashboard
- `GET /api/v1/dashboard/metrics` - Get dashboard metrics
- `GET /api/v1/dashboard/recent-requests` - Get recent requests

### Reports
- `GET /api/v1/reports/summary` - Get reports summary
- `GET /api/v1/reports/agent-performance` - Get agent performance
- `GET /api/v1/reports/export` - Export reports to CSV

### Settings
- `GET /api/v1/settings` - Get settings
- `PUT /api/v1/settings` - Update settings

### Health
- `GET /api/v1/health` - Health check