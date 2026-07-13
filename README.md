# Employee Management System API

REST API for managing employees, departments, roles, and audit logs with authentication.

## Features

- **Authentication**: User registration and login with JWT tokens
- **Employee Management**: CRUD operations with search, filtering, and pagination
- **Department Management**: Department hierarchy with manager assignments
- **Role Management**: Company-wide and department-specific roles with permissions
- **Audit Logging**: Complete audit trail for all changes
- **CSV Export**: Export employee data to CSV format

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t employee-management-system .
docker run -p 8000:8000 employee-management-system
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

- **Interactive API docs**: http://localhost:8000/docs
- **OpenAPI schema**: http://localhost:8000/openapi.json
- **Health check**: http://localhost:8000/api/v1/health

## Sample Data

The application comes pre-seeded with:
- Admin user: `admin@company.com` / `admin123`
- 3 departments: IT, HR, Sales
- 4 sample employees with different statuses and employment types
- Admin and Employee roles

## Key Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - User login
- `GET /api/v1/auth/me` - Get current user profile

### Employees
- `GET /api/v1/employees` - List employees (with search, filters, pagination)
- `POST /api/v1/employees` - Create employee
- `GET /api/v1/employees/{id}` - Get employee details
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Soft delete employee
- `GET /api/v1/employees/export` - Export employees to CSV

### Departments
- `GET /api/v1/departments` - List departments
- `POST /api/v1/departments` - Create department
- `GET /api/v1/departments/{id}` - Get department details
- `PUT /api/v1/departments/{id}` - Update department
- `DELETE /api/v1/departments/{id}` - Soft delete department

### Roles
- `GET /api/v1/roles` - List roles
- `POST /api/v1/roles` - Create role
- `GET /api/v1/roles/{id}` - Get role details
- `PUT /api/v1/roles/{id}` - Update role
- `DELETE /api/v1/roles/{id}` - Soft delete role

### Audit Logs
- `GET /api/v1/audit-logs` - List audit logs (with filters and pagination)

## Business Rules

- **Soft Delete**: Records are marked as deleted instead of being physically removed
- **Referential Integrity**: Cannot delete departments/roles with active employees
- **Unique Constraints**: Email addresses and names must be unique (excluding deleted records)
- **Auto-generation**: Employee IDs are automatically generated as EMP-001, EMP-002, etc.
- **Audit Trail**: All create, update, and delete operations are logged

## Configuration

Copy `.env.example` to `.env` and adjust settings:

```bash
cp .env.example .env
```

Key configuration options:
- `APP_BASE_PATH`: Base path for API (useful for reverse proxy deployments)
- `JWT_SECRET`: Secret key for JWT token signing (change in production!)

## Architecture

- **FastAPI**: Modern Python web framework with automatic API documentation
- **In-Memory Storage**: Uses Python dictionaries for data persistence
- **Pydantic**: Data validation and serialization
- **JWT Authentication**: Stateless token-based authentication
- **Soft Delete Pattern**: Maintains data integrity while allowing "deletion"

## Production Considerations

This implementation uses in-memory storage for simplicity. For production use:

1. Replace in-memory storage with a proper database (PostgreSQL, MySQL)
2. Use proper password hashing (bcrypt instead of SHA-256)
3. Implement proper JWT key management and rotation
4. Add rate limiting and security headers
5. Use environment variables for all configuration
6. Add comprehensive logging and monitoring
7. Implement proper error handling and validation