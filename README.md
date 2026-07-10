# Teacher Attendance Management System API

A FastAPI-based REST API for managing teacher attendance with approval workflows and role-based access control.

## Features

- **Attendance Management**: Track teacher attendance with various status types (present, absent, late, half_day, sick_leave)
- **Approval Workflows**: Multi-level approval system for attendance records
- **Role-Based Access**: Support for different user roles (teacher, department_head, hr_manager, administrator, principal)
- **Department Organization**: Organize users by departments with department heads
- **Bulk Operations**: Bulk approve multiple attendance records
- **Reporting**: Generate attendance summary reports with department breakdown
- **Filtering & Pagination**: Advanced filtering and pagination for all list endpoints

## Quick Start

### Using Docker

```bash
# Build and run the container
docker build -t teacher-attendance-api .
docker run -p 8000:8000 teacher-attendance-api
```

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py

# Or with uvicorn directly
uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://localhost:8000`

## API Documentation

- **Interactive API Docs**: http://localhost:8000/docs (Swagger UI)
- **Alternative Docs**: http://localhost:8000/redoc (ReDoc)
- **OpenAPI Spec**: http://localhost:8000/openapi.json

## Key Endpoints

### Attendance Records
- `GET /api/v1/attendance` - List attendance records with filtering
- `POST /api/v1/attendance` - Create new attendance record  
- `GET /api/v1/attendance/{id}` - Get specific attendance record
- `PUT /api/v1/attendance/{id}` - Update attendance record
- `DELETE /api/v1/attendance/{id}` - Delete attendance record
- `POST /api/v1/attendance/{id}/approve` - Approve attendance record
- `POST /api/v1/attendance/bulk-approve` - Bulk approve records

### Users
- `GET /api/v1/users` - List users with filtering and pagination
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/{id}` - Get user details
- `PUT /api/v1/users/{id}` - Update user

### Departments  
- `GET /api/v1/departments` - List all departments
- `POST /api/v1/departments` - Create new department
- `GET /api/v1/departments/{id}` - Get department details
- `PUT /api/v1/departments/{id}` - Update department

### Reports
- `GET /api/v1/reports/attendance-summary` - Generate attendance summary report

### Health Check
- `GET /api/v1/health` - Service health status

## Data Model

### User Roles
- **teacher**: Regular teaching staff
- **department_head**: Department leader with approval rights
- **hr_manager**: HR staff with system-wide access
- **administrator**: System administrator
- **principal**: School principal with full access

### Attendance Status Types
- **present**: Regular attendance
- **absent**: Not present
- **late**: Late arrival
- **half_day**: Half day attendance
- **sick_leave**: Medical leave

### Approval Status
- **pending**: Awaiting approval
- **approved**: Approved by authorized personnel
- **rejected**: Rejected with comments

## Business Rules

1. **Unique Attendance**: Only one attendance record per user per date
2. **Time Validation**: Check-out time must be after check-in time
3. **Approval Workflow**: Only pending records can be approved/rejected
4. **Edit Restrictions**: Approved records cannot be modified
5. **Department Validation**: Users must belong to existing departments
6. **Role Permissions**: Department heads can approve records for their department users

## Sample Data

The application comes pre-loaded with sample data including:
- 3 departments (Mathematics, Science, English)
- 4 users with different roles
- 7 days of attendance records with varied patterns

## Environment Variables

- `APP_BASE_PATH`: Base path for the application (default: empty)
- `API_VERSION`: API version (default: v1)
- `DEBUG`: Debug mode (default: false)
- `LOG_LEVEL`: Logging level (default: info)

## Technology Stack

- **Framework**: FastAPI 0.104+
- **Server**: Uvicorn with ASGI
- **Validation**: Pydantic v2
- **Storage**: In-memory dictionary (no external database required)
- **Documentation**: Automatic OpenAPI/Swagger generation

## Development

The application uses an in-memory data store for simplicity and quick deployment. All data is reset when the application restarts. For production use, integrate with a persistent database by replacing the storage layer in `src/services/core.py`.

### Project Structure

```
src/
├── __init__.py          # Package initialization
├── main.py             # FastAPI application and configuration
├── database.py         # In-memory store management
├── models.py           # Entity collection definitions
├── schemas.py          # Pydantic request/response models
├── routes/
│   ├── __init__.py
│   └── api.py          # API route handlers
└── services/
    ├── __init__.py
    └── core.py         # Business logic and CRUD operations
```

## License

This project is provided as-is for educational and development purposes.