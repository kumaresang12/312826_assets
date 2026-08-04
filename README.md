# Service Request Tracker API

A comprehensive service request management system with SLA tracking, user management, and reporting capabilities.

## Features

- **Service Request Management**: Create, update, track, and manage service requests
- **User Management**: Support for admin, agent, and employee roles
- **Category Management**: Organize requests by service categories
- **SLA Tracking**: Define and monitor service level agreements
- **Comments & Attachments**: Add notes and files to requests
- **Dashboard & Reports**: Analytics and reporting capabilities
- **Bulk Operations**: Update multiple requests at once

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t service-request-tracker .
docker run -p 8000:8000 service-request-tracker
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py
```

The API will be available at `http://localhost:8000`

## API Documentation

Once running, visit:
- API docs: `http://localhost:8000/docs` (Swagger UI)
- Alternative docs: `http://localhost:8000/redoc`

## Sample Data

The application includes sample data for testing:

### Users
- **Admin**: admin@company.com / admin123
- **Agent**: agent@company.com / agent123  
- **Employee**: employee@company.com / employee123

### Categories
- IT Support
- Human Resources
- Facilities

### Sample Requests
- Laptop Performance Issues (High Priority)
- Password Reset Request (Medium Priority)
- New Employee Onboarding (Medium Priority)
- Office Temperature Control (Low Priority)

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User authentication

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics

### Service Requests
- `GET /api/v1/requests` - List requests (with filtering/pagination)
- `POST /api/v1/requests` - Create new request
- `GET /api/v1/requests/{id}` - Get request details
- `PUT /api/v1/requests/{id}` - Update request
- `DELETE /api/v1/requests/{id}` - Delete request
- `PATCH /api/v1/requests/bulk-update` - Bulk update requests

### Comments
- `GET /api/v1/requests/{id}/comments` - Get request comments
- `POST /api/v1/requests/{id}/comments` - Add comment

### Attachments
- `POST /api/v1/requests/{id}/attachments` - Upload attachment

### Categories
- `GET /api/v1/categories` - List categories
- `POST /api/v1/categories` - Create category
- `PUT /api/v1/categories/{id}` - Update category
- `DELETE /api/v1/categories/{id}` - Delete category

### Users
- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `PUT /api/v1/users/{id}` - Update user
- `DELETE /api/v1/users/{id}` - Delete user

### SLA Policies
- `GET /api/v1/sla-policies` - List SLA policies
- `POST /api/v1/sla-policies` - Create SLA policy
- `PUT /api/v1/sla-policies/{id}` - Update SLA policy
- `DELETE /api/v1/sla-policies/{id}` - Delete SLA policy

### Reports
- `GET /api/v1/reports/requests` - Get request analytics
- `GET /api/v1/reports/export` - Export report data

## Request Status Flow

Requests follow this status lifecycle:
- `open` → `in_progress` → `resolved` → `closed`

## SLA Status Calculation

- **on_time**: Due date is more than 4 hours away
- **at_risk**: Due date is within 4 hours
- **overdue**: Past due date

## Business Rules

- Only admin/agent users can be assigned to requests
- Employees can create requests but cannot be assigned
- Categories cannot be deleted if they have active requests
- Users cannot be deleted if they have assigned requests
- Maximum 3 attachments per request, 5MB per file
- Bulk operations limited to 100 items

## Architecture

- **FastAPI**: Modern Python web framework
- **In-Memory Storage**: Simple dict-based data persistence
- **Pydantic**: Data validation and serialization
- **UUID**: Primary keys for all entities
- **RESTful API**: Standard HTTP methods and status codes

## Environment Variables

- `APP_BASE_PATH`: Base path prefix for the application (optional)
- `CORS_ORIGINS`: Allowed CORS origins (default: "*")

## Development

The application uses in-memory storage for simplicity. Data is reset on application restart. For production use, integrate with a persistent database like PostgreSQL.

### Project Structure

```
src/
├── __init__.py
├── main.py              # FastAPI application setup
├── database.py          # In-memory storage
├── models.py           # Entity definitions
├── schemas.py          # Pydantic models
├── routes/
│   ├── __init__.py
│   └── api.py          # API route handlers
└── services/
    ├── __init__.py
    └── core.py         # Business logic
```

## License

MIT License - see LICENSE file for details.