# Employee Onboarding Portal API

API for managing employee onboarding workflows, provisioning tasks, and compliance tracking.

## Features

- **Employee Management**: Create, update, and track employees through the onboarding process
- **Provisioning Tasks**: Manage system access provisioning across multiple platforms (Okta, Azure AD, Microsoft 365, Salesforce, SAP ERP, VPN, Badge)
- **Compliance Checks**: Track background checks, I-9 verification, drug screens, offer letters, and budget approvals
- **Dashboard**: Real-time statistics on onboarding progress and readiness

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
docker build -t employee-onboarding-portal .
```

2. Run the container:
```bash
docker run -p 8000:8000 employee-onboarding-portal
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Employees
- `GET /api/v1/employees` - List all employees with filtering and pagination
- `POST /api/v1/employees` - Create a new employee
- `GET /api/v1/employees/{id}` - Get employee by ID
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Delete employee

### Provisioning Tasks
- `GET /api/v1/provisioning-tasks` - List all provisioning tasks
- `POST /api/v1/provisioning-tasks` - Create a new provisioning task
- `GET /api/v1/provisioning-tasks/{id}` - Get task by ID
- `PUT /api/v1/provisioning-tasks/{id}` - Update task
- `DELETE /api/v1/provisioning-tasks/{id}` - Delete task
- `POST /api/v1/provisioning-tasks/{id}/retry` - Retry a failed task

### Compliance Checks
- `GET /api/v1/compliance-checks` - List all compliance checks
- `POST /api/v1/compliance-checks` - Create a new compliance check
- `GET /api/v1/compliance-checks/{id}` - Get check by ID
- `PUT /api/v1/compliance-checks/{id}` - Update check
- `DELETE /api/v1/compliance-checks/{id}` - Delete check

### Dashboard
- `GET /api/v1/dashboard/stats` - Get onboarding statistics

## Role Packages

When creating an employee, the `role_package` determines which provisioning tasks are auto-created:

| Role Package | Systems |
|-------------|---------|
| standard_user | Okta, Azure AD, Microsoft 365, VPN, Badge |
| developer | All standard_user + Salesforce |
| manager | All standard_user + Salesforce, SAP ERP |
| executive | All systems |
| contractor | Okta, Azure AD, VPN |

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |

## Data Storage

This application uses an in-memory data store. Data is seeded with sample employees, provisioning tasks, and compliance checks on startup. Data does not persist between restarts.