# Employee Onboarding Workflow API

API for managing employee onboarding workflows including document collection, task assignments, and status tracking.

## Features

- **Employee Management**: Create, update, and track employees through the onboarding process
- **Gate System**: 4-gate checkpoint system for onboarding approval workflow
- **Task Management**: Assign and track onboarding tasks by category and priority
- **Document Management**: Collect and verify required onboarding documents
- **Dashboard**: View statistics and at-risk employees

## Quick Start

### Local Development

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

3. Access the API at http://localhost:8000

### Docker

1. Build the image:
```bash
docker build -t employee-onboarding-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 employee-onboarding-api
```

## API Documentation

Once running, access the interactive API documentation at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health check

### Employees
- `GET /api/v1/employees` - List all employees
- `POST /api/v1/employees` - Create new employee
- `GET /api/v1/employees/{id}` - Get employee details
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Delete employee
- `POST /api/v1/employees/{id}/gates/{gate}/approve` - Approve gate checkpoint

### Tasks
- `GET /api/v1/tasks` - List all tasks
- `POST /api/v1/tasks` - Create new task
- `GET /api/v1/tasks/{id}` - Get task details
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task
- `POST /api/v1/tasks/{id}/complete` - Mark task as completed

### Documents
- `GET /api/v1/documents` - List all documents
- `POST /api/v1/documents` - Create new document
- `GET /api/v1/documents/{id}` - Get document details
- `PUT /api/v1/documents/{id}` - Update document
- `DELETE /api/v1/documents/{id}` - Delete document
- `POST /api/v1/documents/{id}/verify` - Verify or reject document

### Dashboard
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/at-risk` - Get at-risk employees

## Gate System

The onboarding workflow uses a 4-gate checkpoint system:

1. **Gate 1**: Initial paperwork and documentation
2. **Gate 2**: System access and provisioning
3. **Gate 3**: Equipment and workspace setup
4. **Gate 4**: Final orientation and completion

Gates must be approved in sequential order.

## Data Model

### Employee
- Basic info (name, email, phone)
- Job details (department, title, level)
- Manager information
- Onboarding status and gate progress
- Computed fields (days until start, completion percentage)

### Task
- Linked to employee
- Category (document, provisioning, equipment, orientation)
- Priority (low, medium, high, critical)
- Status tracking with due dates
- Assignment to roles or individuals

### Document
- Linked to employee
- Document types (I-9, W-4, direct deposit, etc.)
- Verification workflow (pending → submitted → verified/rejected)

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| APP_BASE_PATH | Base path prefix for all routes | (empty) |