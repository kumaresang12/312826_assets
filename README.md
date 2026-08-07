# Compliance Training Management API

API for managing compliance training assignments, tracking completions, and handling escalations.

## Features

- **Employee Management**: Create, read, update, and delete employee records
- **Training Programs**: Manage compliance training programs across multiple frameworks (SOX, HIPAA, GDPR, ISO 27001, OSHA)
- **Assignments**: Assign training to employees with due dates and track progress
- **Escalations**: Create and manage escalation workflows for overdue assignments
- **Dashboard**: View compliance metrics and summary statistics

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
4. View API documentation at `http://localhost:8000/docs`

### Docker

1. Build the image:
```bash
docker build -t compliance-training-api .
```

2. Run the container:
```bash
docker run -p 8000:8000 compliance-training-api
```

## API Endpoints

### Health Check
- `GET /api/v1/health` - Service health status

### Employees
- `GET /api/v1/employees` - List employees (with search, filter, pagination)
- `POST /api/v1/employees` - Create employee
- `GET /api/v1/employees/{id}` - Get employee by ID
- `PUT /api/v1/employees/{id}` - Update employee
- `DELETE /api/v1/employees/{id}` - Delete employee

### Training Programs
- `GET /api/v1/training-programs` - List programs (with search, filter, pagination)
- `POST /api/v1/training-programs` - Create program
- `GET /api/v1/training-programs/{id}` - Get program by ID
- `PUT /api/v1/training-programs/{id}` - Update program
- `DELETE /api/v1/training-programs/{id}` - Delete program

### Assignments
- `GET /api/v1/assignments` - List assignments (with filters, pagination)
- `POST /api/v1/assignments` - Create assignment
- `GET /api/v1/assignments/{id}` - Get assignment by ID
- `PUT /api/v1/assignments/{id}` - Update assignment
- `DELETE /api/v1/assignments/{id}` - Delete assignment
- `POST /api/v1/assignments/{id}/complete` - Mark assignment complete
- `POST /api/v1/assignments/{id}/extend` - Extend due date

### Escalations
- `GET /api/v1/escalations` - List escalations (with filters, pagination)
- `POST /api/v1/escalations` - Create escalation
- `GET /api/v1/escalations/{id}` - Get escalation by ID
- `PUT /api/v1/escalations/{id}` - Update escalation
- `POST /api/v1/escalations/{id}/resolve` - Resolve escalation

### Dashboard
- `GET /api/v1/dashboard/summary` - Get compliance dashboard summary
- `GET /api/v1/dashboard/compliance-by-framework` - Get compliance rates by framework

## Data Storage

This application uses an in-memory data store. Data persists for the lifetime of the process but is reset on restart. Sample data is automatically seeded on startup.

## Compliance Frameworks Supported

- **SOX** - Sarbanes-Oxley Act
- **HIPAA** - Health Insurance Portability and Accountability Act
- **GDPR** - General Data Protection Regulation
- **ISO_27001** - Information Security Management
- **OSHA** - Occupational Safety and Health Administration