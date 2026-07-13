# Employee Management System API

Complete REST API for employee, department, and role management with JWT authentication.

## Features

- **Employee Management**: CRUD operations with advanced filtering, search, and export to CSV
- **Department Management**: Hierarchical department structure with manager assignments
- **Role Management**: Flexible role system with department-specific or company-wide roles
- **User Authentication**: JWT-based authentication with role-based access control
- **Audit Trail**: Complete audit logging for all create, update, and delete operations
- **Advanced Filtering**: Multi-parameter filtering with pagination and sorting
- **Data Export**: CSV export functionality for employee data

## Quick Start

### Using Docker

```bash
# Build and run
docker build -t employee-management-api .
docker run -p 8000:8000 employee-management-api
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

- **OpenAPI Spec**: `http://localhost:8000/docs`
- **Health Check**: `http://localhost:8000/api/v1/health`

## Sample Data

The application comes pre-loaded with sample data:

### Departments
- Information Technology
- Human Resources  
- Sales and Marketing

### Roles
- Administrator (company-wide)
- HR Manager (company-wide)
- Employee (company-wide)

### Sample Users
- **Admin**: `admin@company.com` / `admin123`

### Sample Employees
- John Smith (IT, Administrator)
- Sarah Johnson (HR, HR Manager)
- Michael Davis (Sales, Employee)
- Emily Wilson (IT, Employee, On Leave)

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - User login
- `GET /api/v1/auth/me` - Get current user profile

### Employees
- `GET /api/v1/employees` - List employees (with filtering, search, pagination)
- `POST /api/v1/employees` - Create new employee
- `GET /api/v1/employees/{id}` - Get employee by ID
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Soft delete employee
- `GET /api/v1/employees/export` - Export employees to CSV

### Departments
- `GET /api/v1/departments` - List all departments
- `POST /api/v1/departments` - Create new department
- `GET /api/v1/departments/{id}` - Get department by ID
- `PUT /api/v1/departments/{id}` - Update department
- `DELETE /api/v1/departments/{id}` - Soft delete department

### Roles
- `GET /api/v1/roles` - List roles (optionally filtered by department)
- `POST /api/v1/roles` - Create new role
- `GET /api/v1/roles/{id}` - Get role by ID
- `PUT /api/v1/roles/{id}` - Update role
- `DELETE /api/v1/roles/{id}` - Soft delete role

### Audit Logs
- `GET /api/v1/audit-logs` - Get audit trail (with filtering and pagination)

## Advanced Features

### Employee Search and Filtering

The employee list endpoint supports comprehensive filtering:

```bash
GET /api/v1/employees?search=john&department_id={dept_id}&status=ACTIVE&employment_type=FULL_TIME&sort_by=first_name&order=asc&page=1&page_size=20
```

### CSV Export

Export employee data with optional filtering:

```bash
GET /api/v1/employees/export?department_id={dept_id}&status=ACTIVE
```

### Audit Trail

All CUD operations are automatically logged with:
- Entity type and ID
- Action performed (create/update/delete)
- Old and new values (for updates)
- User who made the change
- Timestamp

### Data Relationships

- Employees belong to departments and have roles
- Departments can have manager employees
- Roles can be department-specific or company-wide
- Users can be linked to employee records
- All relationships are validated on create/update

### Business Rules

- Email uniqueness across users and employees
- Employee ID uniqueness within active employees
- Department/role names must be unique
- Cannot delete departments/roles with active employees
- Soft delete preserves data integrity
- Manager assignments validated against active employees

## Data Storage

This implementation uses in-memory storage for simplicity. All data is stored in Python dictionaries and persists only for the lifetime of the application process.

## Architecture

- **FastAPI** - Modern Python web framework
- **Pydantic v2** - Data validation and serialization
- **In-memory storage** - Simple dict-based data persistence
- **JWT-like tokens** - Simple authentication (demo purposes)
- **Audit logging** - Automatic change tracking
- **Soft deletes** - Data preservation with deletion timestamps

## Environment Variables

- `APP_BASE_PATH` - Optional path prefix for deployment (e.g., `/api`)

## Production Considerations

For production use, consider:

1. Replace in-memory storage with a real database (PostgreSQL, etc.)
2. Implement proper JWT tokens with expiration and refresh
3. Add comprehensive input validation and rate limiting
4. Implement proper password hashing (bcrypt with random salts)
5. Add comprehensive error handling and logging
6. Implement proper RBAC with permission checking
7. Add API versioning and backward compatibility
8. Implement database migrations and backups